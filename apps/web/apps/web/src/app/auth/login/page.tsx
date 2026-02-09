"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Mail, ArrowRight, Loader2, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    login: "", // Pode ser Email ou CPF/CNPJ
    password: ""
  });

  const handleLogin = async () => {
    if (!formData.login || !formData.password) return alert("Preencha tudo!");

    try {
      setLoading(true);
      // Chama o Backend para verificar senha
      const res = await fetch("http://localhost:3001/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        // AQUI ESTÁ O SEGREDO: Salvar o Token no navegador
        localStorage.setItem("chatflow_token", data.token);
        localStorage.setItem("chatflow_user", JSON.stringify(data.user));
        
        router.push("/dashboard"); // Manda pro painel
      } else {
        alert("Erro: " + data.error);
      }
    } catch (error) {
      alert("Erro ao conectar com o servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] p-4 relative overflow-hidden">
      {/* Fundo Estilo Arlecchino */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a0505] via-[#0a0a0a] to-black pointer-events-none" />
      
      <Card className="w-full max-w-md bg-[#0f0f0f]/80 border-[#333] backdrop-blur-xl relative z-10 text-slate-100 shadow-2xl shadow-red-900/10">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-12 h-12 bg-red-900/20 rounded-full flex items-center justify-center mb-4 border border-red-900/50">
             <LogIn className="w-6 h-6 text-red-500" />
          </div>
          <CardTitle className="text-2xl font-bold text-white">Bem-vindo de volta</CardTitle>
          <CardDescription className="text-slate-500">
            Acesse seu painel de atendimento
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="space-y-2">
               <Label className="text-slate-300">Email ou CPF/CNPJ</Label>
               <div className="relative">
                 <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                 <Input 
                    className="pl-9 bg-[#0a0a0a] border-[#333] text-white focus-visible:ring-red-900" 
                    placeholder="seu@email.com"
                    value={formData.login}
                    onChange={e => setFormData({...formData, login: e.target.value})}
                 />
               </div>
            </div>
            
            <div className="space-y-2">
               <div className="flex justify-between">
                  <Label className="text-slate-300">Senha</Label>
                  <span className="text-xs text-red-400 cursor-pointer hover:underline">Esqueceu?</span>
               </div>
               <div className="relative">
                 <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                 <Input 
                    type="password" 
                    className="pl-9 bg-[#0a0a0a] border-[#333] text-white focus-visible:ring-red-900" 
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                    onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                 />
               </div>
            </div>

            <Button onClick={handleLogin} disabled={loading} className="w-full bg-[#8a1c1c] hover:bg-[#a62323] text-white font-bold h-11 transition-all shadow-[0_0_15px_rgba(138,28,28,0.3)]">
              {loading ? <Loader2 className="animate-spin" /> : <span className="flex items-center">Entrar no Sistema <ArrowRight className="ml-2 w-4 h-4" /></span>}
            </Button>
          </div>

          <div className="text-center text-sm text-slate-500 mt-4">
            Não tem uma conta?{" "}
            <Link href="/auth/register" className="text-red-400 hover:text-red-300 font-medium hover:underline">
              Criar agora
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}