import { useState } from "react";
import Hero from "@/components/Hero";
import SearchSection from "@/components/SearchSection";
import FeaturesSection from "@/components/FeaturesSection";
import StatsSection from "@/components/StatsSection";
import CatalogSection from "@/components/CatalogSection";
import Footer from "@/components/Footer";
import AuthModal from "@/components/AuthModal";
import Chatbot from "@/components/Chatbot";
import Banner from "@/components/Banner";

const Index = () => {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"breeder" | "buyer">("breeder");

  return (
    <div className="min-h-screen">
      <Banner />
      <Hero onOpenAuth={(tab) => {
        setAuthModalTab(tab);
        setIsAuthModalOpen(true);
      }} />
      <SearchSection />
      <FeaturesSection />
      <StatsSection />
      <CatalogSection />
      <Footer />
      
      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultTab={authModalTab}
      />
      
      <Chatbot />
    </div>
  );
};

export default Index;
