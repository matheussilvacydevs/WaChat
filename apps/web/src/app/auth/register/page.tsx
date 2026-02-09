"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Smartphone, QrCode, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { io } from "socket.io-client";
import { useRouter } from "next/navigation";

// Conecta ao servidor Socket
const socket = io("http://localhost:3001");

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  // Dados do Formulário
  const [formData, setFormData] = useState({
    name: "",
    document: "",
    email: "",
    password: ""
  });

  // Estado da Conexão WhatsApp
  const [method, setMethod] = useState<"qr" | "code" | null>(null);
  const [phone, setPhone] = useState("");
  const [pairingCode, setPairingCode] = useState("");
  const [qrCodeData, setQrCodeData] = useState("");
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Escuta eventos do servidor
    socket.on("qr_code", (qr) => setQrCodeData(qr));
    
    socket.on("pairing_code", (code) => {
      setLoading(false);
      setPairingCode(code);
    });

    socket.on("status", (status) => {
      if (status === "connected") {
        setIsConnected(true);
      }
    });

    return () => {
      socket.off("qr_code");
      socket.off("pairing_code");
      socket.off("status");
    };
  }, []);

  const handleRegister = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:3001/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        alert("Conta criada com sucesso! Redirecionando...");
        router.push("/dashboard");
      } else {
        alert("Erro: " + data.error);
      }
    } catch (error) {
      alert("Erro ao conectar com o servidor.");
    } finally {
      setLoading(false);
    }
  };

  const requestPairingCode = () => {
    if (phone.length < 10) return alert("Digite um número válido (Ex: 5592...)");
    setLoading(true);
    socket.emit("request_code", phone.replace(/\D/g, ""));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none" />
      
      <Card className="w-full max-w-lg bg-slate-900/50 border-slate-800 backdrop-blur-xl relative z-10 text-slate-100 shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-white">
            {step === 1 ? "Criar Conta" : "Conectar WhatsApp"}
          </CardTitle>
          <CardDescription className="text-slate-400">
            {step === 1 ? "Preencha seus dados para começar" : isConnected ? "Tudo pronto!" : "Escolha como deseja conectar"}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          
          {/* PASSO 1: DADOS PESSOAIS */}
          {step === 1 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-left-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                   <Label>Nome</Label>
                   <Input 
                      className="bg-slate-950 border-slate-800 text-white" 
                      onChange={e => setFormData({...formData, name: e.target.value})}
                   />
                </div>
                <div className="space-y-2">
                   <Label>CPF/CNPJ</Label>
                   <Input 
                      className="bg-slate-950 border-slate-800 text-white" 
                      onChange={e => setFormData({...formData, document: e.target.value})}
                   />
                </div>
              </div>
              <div className="space-y-2">
                 <Label>Email</Label>
                 <Input 
                    type="email" 
                    className="bg-slate-950 border-slate-800 text-white" 
                    onChange={e => setFormData({...formData, email: e.target.value})}
                 />
              </div>
              <div className="space-y-2">
                 <Label>Senha</Label>
                 <Input 
                    type="password" 
                    className="bg-slate-950 border-slate-800 text-white" 
                    onChange={e => setFormData({...formData, password: e.target.value})}
                 />
              </div>
              <Button onClick={() => setStep(2)} className="w-full bg-emerald-600 hover:bg-emerald-700 font-bold h-11 mt-2">
                Próximo Passo <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          )}

          {/* PASSO 2: CONEXÃO WHATSAPP */}
          {step === 2 && !isConnected && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              
              {/* Seletor de Método (BOTÕES NOVOS) */}
              {!method && (
                 <div className="grid grid-cols-2 gap-4">
                    <Button variant="outline" onClick={() => setMethod("code")} className="h-24 flex flex-col gap-2 border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-emerald-400 hover:border-emerald-500/50 transition-all">
                       <Smartphone className="w-8 h-8" />
                       Usar Código
                    </Button>
                    <Button variant="outline" onClick={() => setMethod("qr")} className="h-24 flex flex-col gap-2 border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-emerald-400 hover:border-emerald-500/50 transition-all">
                       <QrCode className="w-8 h-8" />
                       Usar QR Code
                    </Button>
                 </div>
              )}

              {/* Método: Código de Pareamento */}
              {method === "code" && (
                 <div className="bg-slate-950/50 p-6 rounded-xl border border-slate-800 text-center space-y-4">
                    {!pairingCode ? (
                       <>
                          <Input 
                             placeholder="Ex: 5592999999999" 
                             className="bg-slate-900 border-slate-700 text-center text-lg tracking-widest text-white"
                             value={phone}
                             onChange={e => setPhone(e.target.value)}
                          />
                          <Button onClick={requestPairingCode} disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700">
                             {loading ? <Loader2 className="animate-spin" /> : "Gerar Código"}
                          </Button>
                       </>
                    ) : (
                       <div className="space-y-2">
                          <p className="text-sm text-slate-400">Digite este código no seu celular:</p>
                          <div className="bg-slate-900 p-4 rounded-lg border border-emerald-500/50 text-3xl font-mono tracking-[0.3em] text-emerald-400 shadow-lg shadow-emerald-500/10">
                             {pairingCode}
                          </div>
                       </div>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => setMethod(null)} className="text-slate-500 hover:text-white">Voltar</Button>
                 </div>
              )}

              {/* Método: QR Code */}
              {method === "qr" && (
                 <div className="flex flex-col items-center gap-4 bg-white p-6 rounded-xl">
                    {qrCodeData ? (
                       <QRCodeSVG value={qrCodeData} size={200} />
                    ) : (
                       <div className="w-[200px] h-[200px] flex items-center justify-center text-slate-400">
                          <Loader2 className="w-8 h-8 animate-spin text-slate-900" />
                       </div>
                    )}
                    <p className="text-slate-900 text-sm font-medium">Abra o WhatsApp e escaneie</p>
                    <Button variant="ghost" size="sm" onClick={() => setMethod(null)} className="text-slate-500">Voltar</Button>
                 </div>
              )}

            </div>
          )}

          {/* SUCESSO: Conectado */}
          {isConnected && (
             <div className="bg-emerald-950/30 border border-emerald-900 p-6 rounded-xl text-center space-y-4 animate-in zoom-in">
                <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                   <CheckCircle2 className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-emerald-400">WhatsApp Conectado!</h3>
                <p className="text-sm text-slate-400">Agora podemos finalizar a criação da sua conta.</p>
                
                <Button onClick={handleRegister} disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11">
                   {loading ? <Loader2 className="animate-spin" /> : "Finalizar Cadastro"}
                </Button>
             </div>
          )}

        </CardContent>
      </Card>
    </div>
  );
}
