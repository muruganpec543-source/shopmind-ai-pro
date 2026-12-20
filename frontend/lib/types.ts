export type Role = "customer" | "store_owner" | "admin";
export type User = { id: number; name: string; email: string; role: Role; store_id: number | null };
export type Store = { id: number; name: string; slug: string; description: string; policies: string };
export type Category = { id: number; store_id: number; name: string };
export type Product = {
  id: number; store_id: number; category_id: number | null; name: string; description: string;
  price: number; image_url: string; stock: number; is_active: boolean;
};
export type Page<T> = { items: T[]; total: number; page: number; page_size: number; pages: number };
export type CartLine = { product: Product; quantity: number; line_total: number };
export type Cart = { items: CartLine[]; subtotal: number; item_count: number };
export type OrderItem = { product_id: number; product_name: string; quantity: number; unit_price: number };
export type Order = {
  id: number; store_id: number; total: number; status: string; shipping_address: string;
  created_at: string | null; items: OrderItem[];
  customer_name?: string | null; customer_email?: string | null;
};
export type Stats = {
  products: number; orders: number; pending_orders: number; revenue: number;
  low_stock: { id: number; name: string; stock: number }[];
};
export type Conversation = { id: number; title: string; store_id: number; created_at: string | null };
export type ChatMessage = { id: number; role: "user" | "assistant"; agent: string | null; content: string };
export type ChatReply = { conversation_id: number; agent: string; response: string };
