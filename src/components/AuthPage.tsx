import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";

const AuthPage = () => {
  const { user, signIn, signUp, loading } = useAuth();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
    user_type: 'buyer' as 'breeder' | 'buyer',
    location: '',
    farm_name: '',
    poultry_specialization: [] as string[],
    buyer_type: ''
  });

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleInputChange = (field: string, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSpecializationChange = (specialization: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      poultry_specialization: checked
        ? [...prev.poultry_specialization, specialization]
        : prev.poultry_specialization.filter(s => s !== specialization)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLogin) {
      await signIn(formData.email, formData.password);
    } else {
      const userData = {
        full_name: formData.full_name,
        user_type: formData.user_type,
        phone: formData.phone,
        location: formData.location,
        ...(formData.user_type === 'breeder' && {
          farm_name: formData.farm_name,
          poultry_specialization: formData.poultry_specialization
        }),
        ...(formData.user_type === 'buyer' && {
          buyer_type: formData.buyer_type
        })
      };
      
      await signUp(formData.email, formData.password, userData);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              {isLogin ? 'Connexion' : 'Inscription'}
            </CardTitle>
            <CardDescription className="text-center">
              {isLogin 
                ? 'Connectez-vous à votre compte' 
                : 'Créez votre compte pour accéder à la marketplace'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  required
                />
              </div>

              {!isLogin && (
                <Tabs 
                  value={formData.user_type} 
                  onValueChange={(value) => handleInputChange('user_type', value)}
                  className="w-full"
                >
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="buyer">Acheteur</TabsTrigger>
                    <TabsTrigger value="breeder">Éleveur</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="buyer" className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label htmlFor="full_name">Nom complet</Label>
                      <Input
                        id="full_name"
                        value={formData.full_name}
                        onChange={(e) => handleInputChange('full_name', e.target.value)}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="phone">Téléphone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="buyer_type">Type d'acheteur</Label>
                      <Select value={formData.buyer_type} onValueChange={(value) => handleInputChange('buyer_type', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionnez votre profil" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="particulier">Particulier</SelectItem>
                          <SelectItem value="restaurant">Restaurant</SelectItem>
                          <SelectItem value="boucher">Boucher</SelectItem>
                          <SelectItem value="cooperative">Coopérative</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="location">Localisation</Label>
                      <Input
                        id="location"
                        value={formData.location}
                        onChange={(e) => handleInputChange('location', e.target.value)}
                        placeholder="Ville, région..."
                      />
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="breeder" className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label htmlFor="full_name_breeder">Nom complet</Label>
                      <Input
                        id="full_name_breeder"
                        value={formData.full_name}
                        onChange={(e) => handleInputChange('full_name', e.target.value)}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="phone_breeder">Téléphone</Label>
                      <Input
                        id="phone_breeder"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="farm_name">Nom de la ferme</Label>
                      <Input
                        id="farm_name"
                        value={formData.farm_name}
                        onChange={(e) => handleInputChange('farm_name', e.target.value)}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Spécialisations</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {['Poules', 'Canards', 'Dindes', 'Oies', 'Lapins', 'Autres'].map(spec => (
                          <div key={spec} className="flex items-center space-x-2">
                            <Checkbox
                              id={spec}
                              checked={formData.poultry_specialization.includes(spec)}
                              onCheckedChange={(checked) => 
                                handleSpecializationChange(spec, checked as boolean)
                              }
                            />
                            <Label htmlFor={spec} className="text-sm">{spec}</Label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="location_breeder">Localisation</Label>
                      <Input
                        id="location_breeder"
                        value={formData.location}
                        onChange={(e) => handleInputChange('location', e.target.value)}
                        placeholder="Ville, région..."
                      />
                    </div>
                  </TabsContent>
                </Tabs>
              )}

              <Button 
                type="submit" 
                className="w-full" 
                disabled={loading}
              >
                {loading ? 'Chargement...' : (isLogin ? 'Se connecter' : "S'inscrire")}
              </Button>
            </form>

            <div className="mt-4 text-center">
              <Button 
                variant="link" 
                onClick={() => setIsLogin(!isLogin)}
                className="text-sm"
              >
                {isLogin 
                  ? "Pas encore de compte ? S'inscrire" 
                  : 'Déjà un compte ? Se connecter'
                }
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthPage;