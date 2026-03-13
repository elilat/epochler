import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/stores/auth';
import { BrandLogo } from './BrandLogo';

export function LoginScreen() {
  const [password, setPassword] = useState('');
  const login = useAuth((s) => s.login);
  const error = useAuth((s) => s.error);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    login(password);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-xs space-y-6 px-6"
      >
        <div className="flex justify-center">
          <BrandLogo variant="full" className="w-full max-w-[220px]" />
        </div>
        <div className="text-center">
          <p className="text-[13px] text-muted-foreground">Autonomous ML Research Agent</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          {error && <p className="text-[13px] text-destructive">{error}</p>}
          <Button type="submit" className="w-full transition-transform duration-200 active:scale-[0.98]">Sign In</Button>
        </form>
      </motion.div>
    </div>
  );
}
