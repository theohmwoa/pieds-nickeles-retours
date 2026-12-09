import { useEffect, useRef, useState, type ReactNode } from "react";
import { CameraIcon, CheckCircle2Icon, PackageIcon, SendIcon, XCircleIcon } from "lucide-react";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { productImage } from "@/images";
import { api, REASON_LABELS, type Order, type ReturnOutcome, type ReturnReason } from "@/api";

// Client connecté simulé : le chat s'ouvre depuis son espace client.
const CUSTOMER_ID = "theo";

type Msg = { id: number; from: "user" | "assistant"; content: ReactNode };
type Composer = { kind: "none" } | { kind: "suggestions"; items: { label: string; onPick: () => void }[] } | { kind: "order-input" } | { kind: "photo" };

const daysAgo = (d: string) => Math.round((Date.now() - new Date(d).getTime()) / 86_400_000);
const euros = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

function OrderCard({ order, onClick }: { order: Order; onClick?: () => void }) {
  const days = daysAgo(order.delivered_on);
  return (
    <Card
      onClick={onClick}
      className="flex flex-row items-center gap-3 p-2 pr-4 transition-colors hover:bg-muted/60 data-[clickable=true]:cursor-pointer"
      data-clickable={!!onClick}
    >
      <img src={productImage(order.product, 200)} alt={order.product} className="size-14 rounded-md object-cover" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium">{order.product}</span>
          <span className="text-xs text-muted-foreground">{order.id}</span>
        </div>
        <div className="text-sm text-muted-foreground">
          {order.color} · taille {order.size} · {euros(order.price)}
        </div>
      </div>
      <Badge variant={days > 60 ? "outline" : "secondary"}>Livrée il y a {days} j</Badge>
    </Card>
  );
}

export default function Return() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState<string | null>(null);
  const [composer, setComposer] = useState<Composer>({ kind: "none" });
  const [orderInput, setOrderInput] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const ctx = useRef<{ firstName: string; orders: Order[]; order?: Order; reason?: ReturnReason; outcome?: ReturnOutcome }>({
    firstName: "",
    orders: [],
  });

  const push = (from: Msg["from"], content: ReactNode) => setMsgs((m) => [...m, { id: nextId.current++, from, content }]);
  const user = (content: ReactNode) => {
    setComposer({ kind: "none" });
    push("user", content);
  };
  const bot = (content: ReactNode, then?: Composer, delay = 650) =>
    new Promise<void>((resolve) => {
      setTyping("");
      setTimeout(() => {
        setTyping(null);
        push("assistant", content);
        if (then) setComposer(then);
        resolve();
      }, delay);
    });
  const say = (label: string, onPick: () => void) => ({ label, onPick });

  // --- Flow -----------------------------------------------------------------

  const start = async () => {
    const [c, orders] = await Promise.all([api.customer(CUSTOMER_ID), api.customerOrders(CUSTOMER_ID)]);
    ctx.current = { firstName: c.first_name, orders };
    await bot(`Bonjour ${c.first_name}, comment pouvons-nous vous aider ?`, menu(), 300);
  };

  const menu = (): Composer => ({
    kind: "suggestions",
    items: [
      say("Retourner un article", () => {
        user("Je souhaite retourner un article");
        askOrder();
      }),
      say("Où est mon remboursement ?", () => {
        user("Où est mon remboursement ?");
        bot("Vous n'avez aucun remboursement en attente. Les remboursements partent le jour où nous validons votre retour.", menu());
      }),
      say("Quelle taille choisir ?", () => {
        user("Quelle taille choisir ?");
        bot("Le conseil taille est disponible directement sur chaque fiche produit.", menu());
      }),
    ],
  });

  const askOrder = () => {
    const { orders } = ctx.current;
    bot(
      <div className="flex flex-col gap-2">
        <p>Votre demande concerne-t-elle l'une de vos {orders.length} dernières commandes ?</p>
        {orders.map((o) => (
          <OrderCard key={o.id} order={o} onClick={() => pickOrder(o.id)} />
        ))}
      </div>,
      { kind: "suggestions", items: [say("Saisir un autre numéro de commande", () => setComposer({ kind: "order-input" }))] },
    );
  };

  const pickOrder = async (orderId: string) => {
    user(`Commande ${orderId}`);
    setTyping("");
    try {
      const e = await api.eligibility(orderId);
      ctx.current.order = e.order;
      if (!e.eligible) {
        await bot(
          <div className="flex flex-col gap-2">
            <OrderCard order={e.order} />
            <p>
              Cette commande a été livrée il y a {e.days_since_delivery} jours. Notre retour gratuit est valable 60 jours,
              nous ne pouvons donc pas accepter ce retour.
            </p>
          </div>,
          { kind: "suggestions", items: [say("Choisir une autre commande", askOrderAgain), say("Retour au menu", toMenu)] },
        );
        return;
      }
      await bot(
        <div className="flex flex-col gap-2">
          <OrderCard order={e.order} />
          <p>Livrée il y a {e.days_since_delivery} jours : le retour est gratuit. Pourquoi souhaitez-vous la retourner ?</p>
        </div>,
        {
          kind: "suggestions",
          items: (Object.keys(REASON_LABELS) as ReturnReason[]).map((r) => say(REASON_LABELS[r], () => pickReason(r))),
        },
      );
    } catch {
      await bot("Je ne trouve pas cette commande. Vérifiez le numéro (il commence par PN-).", { kind: "order-input" });
    }
  };

  const askOrderAgain = () => {
    user("Choisir une autre commande");
    askOrder();
  };
  const toMenu = () => {
    user("Retour au menu");
    bot("Que puis-je faire pour vous ?", menu());
  };

  const pickReason = (r: ReturnReason) => {
    ctx.current.reason = r;
    user(REASON_LABELS[r]);
    bot(
      "Envoyez-nous une photo de la paire, semelles visibles. Elle nous permet de valider votre retour tout de suite, sans attendre que le colis arrive.",
      { kind: "photo" },
    );
  };

  const sendPhoto = async (file: File) => {
    const { order, reason } = ctx.current;
    if (!order || !reason) return;
    user(<img src={URL.createObjectURL(file)} alt="Votre photo" className="max-h-56 rounded-md" />);
    setTyping("Analyse de la photo");
    try {
      const out = await api.createReturn(order.id, reason, file);
      ctx.current.outcome = out;
      setTyping(null);
      showOutcome(out);
    } catch {
      setTyping(null);
      bot("Le service est momentanément indisponible. Réessayez dans un instant.", { kind: "photo" });
    }
  };

  const showOutcome = (out: ReturnOutcome) => {
    const order = ctx.current.order!;
    const voucher = order.price * (1 + out.voucher_bonus_pct / 100);
    const labels: Record<string, string> = {
      echange: `Échanger contre une autre taille`,
      avoir: `Bon d'achat immédiat de ${euros(voucher)}` + (out.voucher_bonus_pct ? ` (+${out.voucher_bonus_pct} %)` : ""),
      remboursement: `Remboursement de ${euros(order.price)}`,
    };
    const ok = out.decision !== "refuse_hors_delai" && out.decision !== "revue_humaine";
    bot(
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 font-medium">
          {ok ? <CheckCircle2Icon className="size-4 text-emerald-600" /> : <XCircleIcon className="size-4 text-amber-600" />}
          {ok ? "Retour accepté" : "Vérification nécessaire"}
          <span className="text-xs font-normal text-muted-foreground">Ticket {out.ticket_id}</span>
        </div>
        <p>{out.message}</p>
        {out.options.length > 0 && <p>Que préférez-vous ?</p>}
      </div>,
      out.options.length
        ? { kind: "suggestions", items: out.options.map((o) => say(labels[o], () => pickOption(o, labels[o]))) }
        : { kind: "suggestions", items: [say("Retour au menu", toMenu)] },
      300,
    );
  };

  const pickOption = (option: string, label: string) => {
    const out = ctx.current.outcome!;
    const order = ctx.current.order!;
    user(label);
    const confirmation =
      option === "avoir"
        ? `Votre bon d'achat est disponible sur votre compte, utilisable dès maintenant.`
        : option === "echange"
          ? `Dites-nous la taille souhaitée en répondant à l'email de confirmation : nous l'expédions dès aujourd'hui.`
          : `Votre remboursement de ${euros(order.price)} part ${out.ship_back ? "dès que votre colis est scanné en point relais" : "aujourd'hui"}.`;
    bot(
      <div className="flex flex-col gap-3">
        <p>{confirmation}</p>
        {out.ship_back ? (
          <Card className="items-center gap-2 p-4 text-center">
            <img src="https://placehold.co/600x400?text=QR+code" alt="QR code de dépôt" className="w-48 rounded-md" />
            <div className="flex items-center gap-2 text-sm font-medium">
              <PackageIcon className="size-4" /> Déposez la paire en point relais
            </div>
            <p className="text-xs text-muted-foreground">Ni carton d'origine ni imprimante : présentez ce QR code.</p>
          </Card>
        ) : (
          <p className="text-muted-foreground">Inutile de nous renvoyer la paire.</p>
        )}
      </div>,
      { kind: "suggestions", items: [say("J'ai une autre question", toMenu), say("C'est tout, merci", () => { user("C'est tout, merci"); bot(`Merci ${ctx.current.firstName}, bonne journée !`); })] },
    );
  };

  useEffect(() => {
    const t = setTimeout(() => {
      start().catch(() => bot("Le service client est momentanément indisponible."));
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- UI -------------------------------------------------------------------

  return (
    <div className="flex justify-center p-4 sm:p-8">
      <Card className="flex h-[calc(100dvh-8rem)] w-full max-w-xl flex-col gap-0 overflow-hidden p-0">
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <Avatar>
            <AvatarFallback className="bg-primary text-primary-foreground">PN</AvatarFallback>
          </Avatar>
          <div>
            <div className="text-sm font-medium">Service client Pieds Nickelés</div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-emerald-500" /> En ligne, réponse immédiate
            </div>
          </div>
        </div>

        <Conversation className="flex-1">
          <ConversationContent>
            {msgs.map((m) => (
              <Message key={m.id} from={m.from}>
                <MessageContent className={m.from === "assistant" ? "rounded-lg bg-muted px-4 py-3" : ""}>{m.content}</MessageContent>
              </Message>
            ))}
            {typing !== null && (
              <Message from="assistant">
                <MessageContent className="flex-row items-center gap-2 rounded-lg bg-muted px-4 py-3 text-muted-foreground">
                  <Spinner /> {typing || "…"}
                </MessageContent>
              </Message>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <div className="border-t p-3">
          {composer.kind === "suggestions" && (
            <Suggestions>
              {composer.items.map((s) => (
                <Suggestion key={s.label} suggestion={s.label} onClick={() => s.onPick()} />
              ))}
            </Suggestions>
          )}
          {composer.kind === "order-input" && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (orderInput.trim()) pickOrder(orderInput.trim().toUpperCase());
                setOrderInput("");
              }}
            >
              <Input autoFocus value={orderInput} onChange={(e) => setOrderInput(e.target.value)} placeholder="Numéro de commande, ex. PN-1001" />
              <Button type="submit" size="icon" disabled={!orderInput.trim()}>
                <SendIcon />
              </Button>
            </form>
          )}
          {composer.kind === "photo" && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) sendPhoto(f);
                  e.target.value = "";
                }}
              />
              <Button className="w-full" onClick={() => fileRef.current?.click()}>
                <CameraIcon /> Prendre ou choisir une photo
              </Button>
            </>
          )}
          {composer.kind === "none" && <div className="h-9" />}
        </div>
      </Card>
    </div>
  );
}
