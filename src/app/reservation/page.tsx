import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Whatsapp from "../components/whatsapp";
import ReservationForm from "./ReservationForm";

export const metadata = {
  title: "Reserve Your Tuk-Tuk | Tuk Tuk Drive",
  description: "Book your self-drive tuk-tuk rental in Sri Lanka. Choose your vehicle, dates, and pickup location, then confirm and pay online.",
};

export default function ReservationPage() {
  return (
    <main>
      <Navbar />
      <ReservationForm />
      <Footer />
      <Whatsapp />
    </main>
  );
}
