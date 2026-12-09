// Photos Unsplash (licence Unsplash, usage libre). Pieds Nickelés est une marque fictive.
const u = (id: string, w = 600) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&fm=jpg&fit=crop`;

export const PRODUCT_IMAGES: Record<string, string> = {
  Sprint: u("1509472290917-08d8d47c5fca"),
  "Flâneuse": u("1552912276-56ef47874741"),
  "Rando Urbaine": u("1586021924063-4aa1c5080c33"),
};

export const productImage = (product: string, w?: number) =>
  w ? PRODUCT_IMAGES[product]?.replace("w=600", `w=${w}`) : PRODUCT_IMAGES[product] ?? "https://placehold.co/600x400";
