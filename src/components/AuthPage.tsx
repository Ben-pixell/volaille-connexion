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
import { ArrowLeft, Sprout, Users, ShoppingCart } from "lucide-react";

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
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
      <div className="absolute top-20 right-20 w-72 h-72 bg-primary/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-20 left-20 w-96 h-96 bg-accent/10 rounded-full blur-3xl"></div>
      
      {/* Header */}
      <div className="relative z-10 p-6">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/')}
            className="flex items-center gap-2 hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à l'accueil
          </Button>
          
          <div className="flex items-center gap-2">
            <Sprout className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold gradient-primary bg-clip-text text-transparent">
              Easy-Volaille
            </span>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
        <Card className="backdrop-blur-sm bg-background/80 border border-white/20 shadow-2xl">
          <CardHeader className="space-y-4 text-center">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center">
              {isLogin ? (
                <ShoppingCart className="h-8 w-8 text-white" />
              ) : (
                <Users className="h-8 w-8 text-white" />
              )}
            </div>
            
            <CardTitle className="text-3xl font-bold">
              <span className="gradient-hero bg-clip-text text-transparent">
                {isLogin ? 'Bon retour !' : 'Rejoignez-nous'}
              </span>
            </CardTitle>
            
            <CardDescription className="text-base">
              {isLogin 
                ? 'Connectez-vous pour accéder à votre espace personnel' 
                : 'Créez votre compte et découvrez la marketplace de volailles'
              }
            </CardDescription>
            
            {!isLogin && (
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="text-center p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <Users className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="text-sm font-medium">Éleveurs</div>
                  <div className="text-xs text-muted-foreground">Vendez vos volailles</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-accent/5 border border-accent/10">
                  <ShoppingCart className="h-6 w-6 text-accent mx-auto mb-2" />
                  <div className="text-sm font-medium">Acheteurs</div>
                  <div className="text-xs text-muted-foreground">Achetez en direct</div>
                </div>
              </div>
            )}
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
                className="w-full gradient-primary text-white font-medium py-3 transition-all hover:scale-105 disabled:hover:scale-100" 
                disabled={loading}
                size="lg"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Chargement...
                  </div>
                ) : (
                  isLogin ? 'Se connecter' : "Créer mon compte"
                )}
              </Button>
            </form>

            <div className="mt-6 text-center space-y-4">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-muted-foreground/20"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="bg-background px-4 text-muted-foreground">ou</span>
                </div>
              </div>
              
              <Button 
                variant="outline" 
                onClick={() => setIsLogin(!isLogin)}
                className="text-sm border-primary/20 hover:bg-primary/5 transition-colors"
              >
                {isLogin 
                  ? "Nouveau sur Easy-Volaille ? Créer un compte" 
                  : 'Vous avez déjà un compte ? Se connecter'
                }
              </Button>
            </div>
          </CardContent>
        </Card>
        </div>
      </div>
      
      {/* Footer info */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 text-center text-sm text-muted-foreground">
        <p>Marketplace de confiance pour l'achat et la vente de volailles en Côte d'Ivoire</p>
      </div>
    </div>
  );
};

export default AuthPage;