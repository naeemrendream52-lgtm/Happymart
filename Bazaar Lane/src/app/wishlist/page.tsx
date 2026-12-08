import { Wishlist } from "@/components/saved-products";

export const metadata={title:"Wishlist"};

export default function WishlistPage() {
  return <div className="shell inner-page">
    <div className="page-intro"><h1>Your wishlist</h1><p>Products you save are kept in this browser.</p></div>
    <Wishlist/>
  </div>;
}
