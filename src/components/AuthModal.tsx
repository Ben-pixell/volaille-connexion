import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Users, ShoppingCart, Sprout } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "breeder" | "buyer";
}

const AuthModal = ({ isOpen, onClose, defaultTab = "breeder" }: AuthModalProps) => {
  const [isLogin, setIsLogin] = useState(true);

  const handleAuthSubmit = (e: React.FormEvent, userType: string) => {
    e.preventDefault();
    // TODO: Implémenter l'authentification avec Supabase
    console.log(`Authentification ${userType}:`, isLogin ? 'Connexion' : 'Inscription');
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
        </DialogHeader>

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
                <form onSubmit={(e) => handleAuthSubmit(e, 'breeder')} className="space-y-4">
                  {!isLogin && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="breeder-name">Nom de l'élevage</Label>
                        <Input id="breeder-name" placeholder="Ferme Dubois" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="poultry-type">Type de volaille</Label>
                        <Select>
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
                        <Input id="location" placeholder="Brazzaville, Bacongo" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Numéro de téléphone</Label>
                        <Input id="phone" type="tel" placeholder="+242 06 123 4567" required />
                      </div>
                    </>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="breeder-email">Email</Label>
                    <Input id="breeder-email" type="email" placeholder="contact@fermedubois.com" required />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="breeder-password">Mot de passe</Label>
                    <Input id="breeder-password" type="password" required />
                  </div>

                  <Button type="submit" className="w-full gradient-primary text-white">
                    {isLogin ? 'Se connecter' : 'Créer mon compte'}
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
                <form onSubmit={(e) => handleAuthSubmit(e, 'buyer')} className="space-y-4">
                  {!isLogin && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="buyer-name">Nom / Entreprise</Label>
                        <Input id="buyer-name" placeholder="Restaurant Le Palmier" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="buyer-type">Type d'acheteur</Label>
                        <Select>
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
                        <Input id="buyer-phone" type="tel" placeholder="+242 05 987 6543" required />
                      </div>
                    </>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="buyer-email">Email</Label>
                    <Input id="buyer-email" type="email" placeholder="contact@restaurant.com" required />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="buyer-password">Mot de passe</Label>
                    <Input id="buyer-password" type="password" required />
                  </div>

                  <Button type="submit" className="w-full gradient-secondary text-white">
                    {isLogin ? 'Se connecter' : 'Créer mon compte'}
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