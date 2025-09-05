import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Users, ShoppingCart, Sprout, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "breeder" | "buyer";
}

const AuthModal = ({ isOpen, onClose, defaultTab = "breeder" }: AuthModalProps) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
    farmName: "",
    phone: "",
    location: "",
    poultryType: "",
    buyerType: ""
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAuth = async (e: React.FormEvent, userType: "breeder" | "buyer") => {
    e.preventDefault();
    
    // Validation côté client pour l'inscription
    if (!isLogin) {
      if (formData.password.length < 6) {
        toast.error("Le mot de passe doit contenir au moins 6 caractères.");
        return;
      }
    }
    
    setIsLoading(true);
    setRateLimited(false);

    try {
      if (isLogin) {
        // Connexion
        const { error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });

        if (error) throw error;
        
        toast.success("Connexion réussie !");
        onClose();
      } else {
        // Inscription
        const redirectUrl = `${window.location.origin}/`;
        const { data, error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              full_name: formData.fullName,
              user_type: userType,
              farm_name: userType === "breeder" ? formData.farmName : null,
              buyer_type: userType === "buyer" ? formData.buyerType : null,
              phone: formData.phone,
              location: formData.location,
              poultry_specialization: userType === "breeder" ? [formData.poultryType] : null,
            }
          }
        });

        if (error) throw error;

        // Créer le profil utilisateur
        if (data.user) {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              full_name: formData.fullName,
              user_type: userType,
              phone: formData.phone,
              location: formData.location || null,
              farm_name: userType === "breeder" ? formData.farmName : null,
              buyer_type: userType === "buyer" ? formData.buyerType : null,
              poultry_specialization: userType === "breeder" ? [formData.poultryType] : null,
            });

          if (profileError) throw profileError;
        }

        toast.success("Inscription réussie ! Vérifiez votre email pour confirmer votre compte.");
        onClose();
      }
    } catch (error: any) {
      console.error("Erreur d'authentification:", error);
      
      if (error.message.includes("over_email_send_rate_limit") || 
          error.message.includes("For security purposes, you can only request this after")) {
        setRateLimited(true);
        toast.error("Trop de tentatives d'inscription. Veuillez attendre avant de réessayer ou utilisez un email différent.");
      } else if (error.message.includes("User already registered")) {
        toast.error("Un compte existe déjà avec cet email. Essayez de vous connecter ou utilisez un autre email.");
      } else if (error.message.includes("Invalid login credentials")) {
        toast.error("Email ou mot de passe incorrect.");
      } else if (error.message.includes("Password should be at least")) {
        toast.error("Le mot de passe doit contenir au moins 6 caractères.");
      } else if (error.message.includes("weak_password")) {
        toast.error("Le mot de passe est trop faible. Utilisez au moins 6 caractères.");
      } else {
        toast.error("Erreur: " + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-center justify-center">
            <Sprout className="h-6 w-6 text-primary" />
            <span className="gradient-primary bg-clip-text text-transparent">
              {isLogin ? 'Connexion' : 'Inscription'}
            </span>
          </DialogTitle>
          <DialogDescription>
            {isLogin ? 'Connectez-vous à votre compte' : 'Créez votre compte pour commencer'}
          </DialogDescription>
        </DialogHeader>

        {rateLimited && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <p className="text-sm text-destructive">
              Trop de tentatives. Attendez quelques minutes ou utilisez un email différent.
            </p>
          </div>
        )}

        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="breeder" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Éleveur
            </TabsTrigger>
            <TabsTrigger value="buyer" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Acheteur
            </TabsTrigger>
          </TabsList>

          {/* Onglet Éleveur */}
          <TabsContent value="breeder">
            <Card className="gradient-card border-0 shadow-medium">
              <CardHeader>
                <CardTitle className="text-center">
                  {isLogin ? 'Connexion Éleveur' : 'Inscription Éleveur'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={(e) => handleAuth(e, 'breeder')} className="space-y-4">
                  {!isLogin && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="breeder-name">Nom de l'élevage</Label>
                        <Input 
                          id="breeder-name" 
                          placeholder="Élevage Akwaba" 
                          value={formData.farmName}
                          onChange={(e) => handleInputChange('farmName', e.target.value)}
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="full-name">Nom complet</Label>
                        <Input 
                          id="full-name" 
                          placeholder="Jean Kouadio" 
                          value={formData.fullName}
                          onChange={(e) => handleInputChange('fullName', e.target.value)}
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="poultry-type">Type de volaille</Label>
                        <Select value={formData.poultryType} onValueChange={(value) => handleInputChange('poultryType', value)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner le type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="chicken">Poulet de chair</SelectItem>
                            <SelectItem value="layers">Pondeuses</SelectItem>
                            <SelectItem value="guinea">Pintades</SelectItem>
                            <SelectItem value="ducks">Canards</SelectItem>
                            <SelectItem value="turkeys">Dindes</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="location">Localisation</Label>
                        <Input 
                          id="location" 
                          placeholder="Abidjan, Plateau" 
                          value={formData.location}
                          onChange={(e) => handleInputChange('location', e.target.value)}
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Numéro de téléphone</Label>
                        <Input 
                          id="phone" 
                          type="tel" 
                          placeholder="+225 05 123 4567" 
                          value={formData.phone}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                          required 
                        />
                      </div>
                    </>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="breeder-email">Email</Label>
                    <Input 
                      id="breeder-email" 
                      type="email" 
                      placeholder="contact@elevageakwaba.ci" 
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      required 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="breeder-password">Mot de passe</Label>
                    <Input 
                      id="breeder-password" 
                      type="password" 
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      required 
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full gradient-primary text-white" 
                    disabled={isLoading}
                  >
                    {isLoading ? "..." : (isLogin ? 'Se connecter' : 'Créer mon compte')}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Acheteur */}
          <TabsContent value="buyer">
            <Card className="gradient-card border-0 shadow-medium">
              <CardHeader>
                <CardTitle className="text-center">
                  {isLogin ? 'Connexion Acheteur' : 'Inscription Acheteur'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={(e) => handleAuth(e, 'buyer')} className="space-y-4">
                  {!isLogin && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="buyer-name">Nom complet</Label>
                        <Input 
                          id="buyer-name" 
                          placeholder="Jean Kouadio" 
                          value={formData.fullName}
                          onChange={(e) => handleInputChange('fullName', e.target.value)}
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="buyer-type">Type d'acheteur</Label>
                        <Select value={formData.buyerType} onValueChange={(value) => handleInputChange('buyerType', value)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner le type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="restaurant">Restaurant</SelectItem>
                            <SelectItem value="wholesaler">Grossiste</SelectItem>
                            <SelectItem value="individual">Particulier</SelectItem>
                            <SelectItem value="supermarket">Supermarché</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="buyer-phone">Numéro de téléphone</Label>
                        <Input 
                          id="buyer-phone" 
                          type="tel" 
                          placeholder="+225 01 987 6543" 
                          value={formData.phone}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                          required 
                        />
                      </div>
                    </>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="buyer-email">Email</Label>
                    <Input 
                      id="buyer-email" 
                      type="email" 
                      placeholder="contact@restaurant.com" 
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      required 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="buyer-password">Mot de passe</Label>
                    <Input 
                      id="buyer-password" 
                      type="password" 
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      required 
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full gradient-secondary text-white"
                    disabled={isLoading}
                  >
                    {isLoading ? "..." : (isLogin ? 'Se connecter' : 'Créer mon compte')}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="text-center text-sm text-muted-foreground">
          {isLogin ? "Pas encore de compte ?" : "Déjà inscrit ?"}{" "}
          <Button 
            variant="link" 
            className="p-0 h-auto font-semibold text-primary"
            onClick={() => setIsLogin(!isLogin)}
          >
            {isLogin ? "S'inscrire" : "Se connecter"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;