"use client";
import { useState } from "react";

const GRADIENTS = [
  "from-indigo-400 to-purple-500", "from-pink-400 to-rose-500", "from-amber-300 to-orange-500",
  "from-emerald-400 to-teal-500", "from-sky-400 to-blue-500", "from-fuchsia-400 to-purple-600",
];
const EMOJI = ["🎧", "👟", "⌨️", "🎒", "⌚", "🧥", "🛍️"];

type Props = { product: { id: number; name: string; image_url: string }; className?: string };

/** Shows the product image, or a colourful gradient + emoji if there is none / it fails to load. */
export default function ProductImage({ product, className = "" }: Props) {
  const [failed, setFailed] = useState(false);
  if (product.image_url && !failed) {
    return <img src={product.image_url} alt={product.name} onError={() => setFailed(true)} className={`object-cover ${className}`} />;
  }
  return (
    <div className={`flex items-center justify-center bg-gradient-to-br text-5xl ${GRADIENTS[product.id % GRADIENTS.length]} ${className}`}>
      {EMOJI[product.id % EMOJI.length]}
    </div>
  );
}
