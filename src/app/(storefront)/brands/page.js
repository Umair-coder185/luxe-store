import DesignersPage from "../designers/page";

export const metadata = {
  title: "Luxury Designers & Brands | Maison de Luxe",
  description: "Browse the world's most coveted luxury fashion houses and contemporary designers.",
};

export const revalidate = 300;

export default function BrandsPage(props) {
  return <DesignersPage {...props} />;
}
