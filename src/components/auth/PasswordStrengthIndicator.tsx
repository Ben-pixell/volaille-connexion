import { useMemo } from 'react';
import { Progress } from '@/components/ui/progress';

interface PasswordStrengthIndicatorProps {
  password: string;
  onStrengthChange?: (strength: number) => void;
}

interface PasswordCriteria {
  label: string;
  test: (password: string) => boolean;
  weight: number;
}

const criteria: PasswordCriteria[] = [
  { label: "Au moins 8 caractères", test: (p) => p.length >= 8, weight: 20 },
  { label: "Au moins 12 caractères", test: (p) => p.length >= 12, weight: 10 },
  { label: "Au moins une majuscule", test: (p) => /[A-Z]/.test(p), weight: 15 },
  { label: "Au moins une minuscule", test: (p) => /[a-z]/.test(p), weight: 15 },
  { label: "Au moins un chiffre", test: (p) => /\d/.test(p), weight: 15 },
  { label: "Au moins un caractère spécial", test: (p) => /[!@#$%^&*(),.?\":{}|<>]/.test(p), weight: 15 },
  { label: "Pas de séquences communes", test: (p) => !/123|abc|qwerty|password/i.test(p), weight: 10 }
];

export const PasswordStrengthIndicator = ({ password, onStrengthChange }: PasswordStrengthIndicatorProps) => {
  const { strength, passedCriteria, strengthLevel } = useMemo(() => {
    if (!password) return { strength: 0, passedCriteria: [], strengthLevel: 'Très faible' };
    
    const passed = criteria.filter(c => c.test(password));
    const totalScore = passed.reduce((sum, c) => sum + c.weight, 0);
    
    let level = 'Très faible';
    if (totalScore >= 80) level = 'Excellent';
    else if (totalScore >= 60) level = 'Fort';
    else if (totalScore >= 40) level = 'Moyen';
    else if (totalScore >= 20) level = 'Faible';
    
    onStrengthChange?.(totalScore);
    
    return {
      strength: totalScore,
      passedCriteria: passed,
      strengthLevel: level
    };
  }, [password, onStrengthChange]);

  const getStrengthColor = () => {
    if (strength >= 80) return 'hsl(var(--success))';
    if (strength >= 60) return 'hsl(var(--warning))';
    if (strength >= 40) return 'hsl(var(--destructive))';
    return 'hsl(var(--muted-foreground))';
  };

  if (!password) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Force du mot de passe</span>
        <span className="text-sm" style={{ color: getStrengthColor() }}>
          {strengthLevel}
        </span>
      </div>
      
      <Progress value={strength} className="h-2" />
      
      <div className="space-y-1">
        {criteria.map((criterion, index) => (
          <div key={index} className="flex items-center space-x-2 text-xs">
            <span 
              className={`w-3 h-3 rounded-full ${
                criterion.test(password) 
                  ? 'bg-success' 
                  : 'bg-muted-foreground/30'
              }`}
            />
            <span className={criterion.test(password) ? 'text-muted-foreground' : 'text-muted-foreground/60'}>
              {criterion.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};