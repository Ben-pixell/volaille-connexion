import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { PasswordStrengthIndicator } from './auth/PasswordStrengthIndicator';
import { PasswordResetRequest } from './auth/PasswordResetRequest';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "breeder" | "buyer";
}

export const AuthModal = ({ isOpen, onClose, defaultTab = "buyer" }: AuthModalProps) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showResetForm, setShowResetForm] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    username: "",
    full_name: "",
    city: "",
    farm_name: "",
    buyer_type: "",
    whatsapp_phone: ""
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const validateForm = () => {
    if (!formData.email || !formData.password) {
      toast({
        title: "Champs requis",
        description: "Veuillez remplir tous les champs obligatoires",
        variant: "destructive"
      });
      return false;
    }

    if (!isLogin) {
      if (!formData.full_name || !formData.city || !formData.whatsapp_phone) {
        toast({
          title: "Champs requis",
          description: "Veuillez remplir tous les champs obligatoires",
          variant: "destructive"
        });
        return false;
      }

      // Validation de la force du mot de passe
      if (formData.password.length < 8) {
        toast({
          title: "Mot de passe trop court",
          description: "Le mot de passe doit contenir au moins 8 caractères",
          variant: "destructive"
        });
        return false;
      }

      if (passwordStrength < 60) {
        toast({
          title: "Mot de passe trop faible",
          description: "Veuillez choisir un mot de passe plus robuste",
          variant: "destructive"
        });
        return false;
      }

      // Validation de la confirmation du mot de passe
      if (formData.password !== formData.confirmPassword) {
        toast({
          title: "Mots de passe différents",
          description: "La confirmation ne correspond pas au mot de passe",
          variant: "destructive"
        });
        return false;
      }
    }

    return true;
  };

  const handleAuth = async (userType: "breeder" | "buyer") => {
    if (!validateForm()) return;

    setLoading(true);
    setRateLimited(false);

    try {
      if (isLogin) {
        const result = await signIn(formData.email, formData.password);
        if (!result.error) {
          onClose();
          resetForm();
        }
      } else {
        const userData = {
          username: formData.full_name,
          full_name: formData.full_name,
          city: formData.city,
          whatsapp_phone: formData.whatsapp_phone,
          user_type: userType,
          farm_name: userType === "breeder" ? formData.farm_name : undefined,
          buyer_type: userType === "buyer" ? formData.buyer_type : undefined,
        };

        const result = await signUp(formData.email, formData.password, userData);
        if (!result.error) {
          onClose();
          resetForm();
        }
      }
    } catch (error: any) {
      if (error.message.includes("rate_limit")) {
        setRateLimited(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      email: "",
      password: "",
      confirmPassword: "",
      username: "",
      full_name: "",
      city: "",
      farm_name: "",
      buyer_type: "",
      whatsapp_phone: ""
    });
    setPasswordStrength(0);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
      setIsLogin(true);
      setShowResetForm(false);
    }
  }, [isOpen]);

  if (showResetForm) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="w-[95vw] max-w-md mx-auto">
          <PasswordResetRequest 
            onBack={() => setShowResetForm(false)}
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-md mx-auto max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-3">
          <DialogTitle className="text-lg sm:text-xl">
            {isLogin ? "Connexion" : "Inscription"}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="breeder" className="text-xs sm:text-sm">Éleveur</TabsTrigger>
            <TabsTrigger value="buyer" className="text-xs sm:text-sm">Acheteur</TabsTrigger>
          </TabsList>

          {/* Onglet Éleveur */}
          <TabsContent value="breeder" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base sm:text-lg">
                  {isLogin ? "Connexion Éleveur" : "Inscription Éleveur"}
                </CardTitle>
                {!isLogin && (
                  <CardDescription className="text-xs sm:text-sm">
                    Créez votre compte d'éleveur pour vendre vos volailles
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6">
                {!isLogin && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="farm_name">Nom de l'élevage</Label>
                      <Input
                        id="farm_name"
                        name="farm_name"
                        placeholder="Élevage Akwaba"
                        value={formData.farm_name}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="full_name">Nom complet</Label>
                      <Input
                        id="full_name"
                        name="full_name"
                        placeholder="Jean Kouadio"
                        value={formData.full_name}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city">Ville</Label>
                      <Input
                        id="city"
                        name="city"
                        placeholder="Abidjan"
                        value={formData.city}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsapp_phone">Numéro WhatsApp</Label>
                      <Input
                        id="whatsapp_phone"
                        name="whatsapp_phone"
                        placeholder="+225 0759934543"
                        value={formData.whatsapp_phone}
                        onChange={handleInputChange}
                      />
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="contact@elevage.com"
                    value={formData.email}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Votre mot de passe"
                      value={formData.password}
                      onChange={handleInputChange}
                      name="password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {!isLogin && formData.password && (
                    <PasswordStrengthIndicator 
                      password={formData.password} 
                      onStrengthChange={setPasswordStrength}
                    />
                  )}
                </div>

                {!isLogin && (
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirmez votre mot de passe"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        name="confirmPassword"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                      <p className="text-sm text-destructive">Les mots de passe ne correspondent pas</p>
                    )}
                  </div>
                )}

                <Button 
                  onClick={() => handleAuth("breeder")}
                  disabled={loading}
                  className="w-full text-sm sm:text-base"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {isLogin ? "Connexion..." : "Inscription..."}
                    </>
                  ) : (
                    isLogin ? "Se connecter" : "S'inscrire"
                  )}
                </Button>

                <div className="space-y-1 sm:space-y-2">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setIsLogin(!isLogin)}
                    className="w-full text-xs sm:text-sm"
                  >
                    {isLogin ? "Pas encore de compte ? S'inscrire" : "Déjà un compte ? Se connecter"}
                  </Button>
                  
                  {isLogin && (
                    <Button 
                      type="button" 
                      variant="ghost" 
                      onClick={() => setShowResetForm(true)}
                      className="w-full text-xs sm:text-sm"
                    >
                      Mot de passe oublié ?
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Acheteur */}
          <TabsContent value="buyer" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base sm:text-lg">
                  {isLogin ? "Connexion Acheteur" : "Inscription Acheteur"}
                </CardTitle>
                {!isLogin && (
                  <CardDescription className="text-xs sm:text-sm">
                    Créez votre compte d'acheteur pour commander des volailles
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6">
                {!isLogin && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="full_name_buyer">Nom complet</Label>
                      <Input
                        id="full_name_buyer"
                        name="full_name"
                        placeholder="Marie Diallo"
                        value={formData.full_name}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="buyer_type">Type d'acheteur</Label>
                      <Select 
                        value={formData.buyer_type} 
                        onValueChange={(value) => setFormData({...formData, buyer_type: value})}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner le type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="restaurant">Restaurant</SelectItem>
                          <SelectItem value="individual">Particulier</SelectItem>
                          <SelectItem value="wholesaler">Grossiste</SelectItem>
                          <SelectItem value="supermarket">Supermarché</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city_buyer">Ville</Label>
                      <Input
                        id="city_buyer"
                        name="city"
                        placeholder="Abidjan"
                        value={formData.city}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsapp_phone_buyer">Numéro WhatsApp</Label>
                      <Input
                        id="whatsapp_phone_buyer"
                        name="whatsapp_phone"
                        placeholder="+225 0759934543"
                        value={formData.whatsapp_phone}
                        onChange={handleInputChange}
                      />
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email_buyer">Email</Label>
                  <Input
                    id="email_buyer"
                    type="email"
                    name="email"
                    placeholder="contact@restaurant.com"
                    value={formData.email}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password-buyer">Mot de passe</Label>
                  <div className="relative">
                    <Input
                      id="password-buyer"
                      type={showPassword ? "text" : "password"}
                      placeholder="Votre mot de passe"
                      value={formData.password}
                      onChange={handleInputChange}
                      name="password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {!isLogin && formData.password && (
                    <PasswordStrengthIndicator 
                      password={formData.password} 
                      onStrengthChange={setPasswordStrength}
                    />
                  )}
                </div>

                {!isLogin && (
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword-buyer">Confirmer le mot de passe</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword-buyer"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirmez votre mot de passe"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        name="confirmPassword"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                      <p className="text-sm text-destructive">Les mots de passe ne correspondent pas</p>
                    )}
                  </div>
                )}

                <Button 
                  onClick={() => handleAuth("buyer")}
                  disabled={loading}
                  className="w-full text-sm sm:text-base"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {isLogin ? "Connexion..." : "Inscription..."}
                    </>
                  ) : (
                    isLogin ? "Se connecter" : "S'inscrire"
                  )}
                </Button>

                <div className="space-y-1 sm:space-y-2">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setIsLogin(!isLogin)}
                    className="w-full text-xs sm:text-sm"
                  >
                    {isLogin ? "Pas encore de compte ? S'inscrire" : "Déjà un compte ? Se connecter"}
                  </Button>
                  
                  {isLogin && (
                    <Button 
                      type="button" 
                      variant="ghost" 
                      onClick={() => setShowResetForm(true)}
                      className="w-full text-xs sm:text-sm"
                    >
                      Mot de passe oublié ?
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;