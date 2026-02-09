"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  Send, Search, MoreVertical, Phone, Video, 
  Inbox, UserCheck, MessageSquare, LogOut, Paperclip, CheckCheck,
  Smile, Image as ImageIcon, FileText, X
} from "lucide-react";
import { io } from "socket.io-client";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import EmojiPicker, { Theme } from "emoji-picker-react"; 

// Conecta Socket
const socket = io("http://localhost:3001");

// --- TIPOS ---
type Message = {
  id: string;
  chatId: string;
  chatName: string;
  senderName: string;
  text: string;     
  type: "text" | "image" | "document"; 
  mediaUrl?: string; 
  time: string;
  isMe: boolean;
  isGroup: boolean;
  avatar: string;
};

type Chat = {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  lastTime: string;
  unread: number;
  status: "pending" | "active"; 
  isGroup: boolean;
  messages: Message[];
};

export default function Dashboard() {
  const router = useRouter();
  
  // Estados
  const [activeTab, setActiveTab] = useState<"pending" | "active">("active");
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [chats, setChats] = useState<Record<string, Chat>>({});
  const [showEmoji, setShowEmoji] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null); // Dados do usuário logado
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- 1. VERIFICAÇÃO DE SEGURANÇA (LOGIN) ---
  useEffect(() => {
    const token = localStorage.getItem("chatflow_token");
    const userStr = localStorage.getItem("chatflow_user");

    if (!token) {
      // Se não tem token, tchau!
      router.push("/auth/login");
    } else {
      // Se tem, carrega os dados do usuário
      if (userStr) setCurrentUser(JSON.parse(userStr));
    }
  }, []);

  // --- 2. ESCUTAR MENSAGENS DO SOCKET ---
  useEffect(() => {
    socket.on("new_message", (msg: Message) => {
      setChats((prev) => {
        const chatId = msg.chatId;
        const currentChat = prev[chatId];
        
        // Lógica: Se sou eu, vai pra active. Se é novo, decide baseado no status anterior.
        const status = currentChat ? currentChat.status : (msg.isMe ? "active" : "pending");

        // Define o texto de resumo
        let previewText = msg.text;
        if (msg.type === "image") previewText = "📷 Imagem";
        if (msg.type === "document") previewText = "📄 Documento";

        const updatedChat: Chat = {
          id: chatId,
          name: currentChat?.name || msg.chatName, 
          avatar: msg.avatar || currentChat?.avatar || "",
          lastMessage: previewText,
          lastTime: msg.time,
          unread: (selectedChatId !== chatId && !msg.isMe) ? (currentChat?.unread || 0) + 1 : 0,
          status: status,
          isGroup: msg.isGroup,
          messages: currentChat ? [...currentChat.messages, msg] : [msg]
        };
        return { ...prev, [chatId]: updatedChat };
      });
    });

    return () => { socket.off("new_message"); };
  }, [selectedChatId]);

  // Scroll automático para baixo
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, selectedChatId]);

  // --- AÇÕES ---

  const handleSend = () => {
    if (!inputText.trim() || !selectedChatId) return;
    
    // Envia para o Backend
    socket.emit("send_message", { chatId: selectedChatId, text: inputText, type: "text" });
    
    setInputText("");
    setShowEmoji(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChatId) return;
    
    alert(`Preparando para enviar: ${file.name}. (Backend receberá atualização em breve)`);
    
    // Simulação visual para você ver como ficará
    const fakeMsg: Message = {
      id: Date.now().toString(),
      chatId: selectedChatId,
      chatName: "Eu",
      senderName: "Eu",
      text: "",
      type: "image",
      mediaUrl: URL.createObjectURL(file), 
      time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
      isMe: true,
      isGroup: false,
      avatar: ""
    };
    // (Na versão final, o backend manda isso via socket, não fazemos manual aqui)
  };

  const handleAcceptChat = (chatId: string) => {
    setChats(prev => ({
      ...prev,
      [chatId]: { ...prev[chatId], status: "active", unread: 0 }
    }));
    setSelectedChatId(chatId);
    setActiveTab("active");
  };

  const handleLogout = () => {
    localStorage.removeItem("chatflow_token");
    localStorage.removeItem("chatflow_user");
    router.push("/auth/login");
  };

  const onEmojiClick = (emojiObject: any) => {
    setInputText((prev) => prev + emojiObject.emoji);
  };

  // Filtros de Lista
  const filteredChats = Object.values(chats)
    .filter(c => c.status === activeTab)
    .sort((a, b) => b.lastTime.localeCompare(a.lastTime));

  const activeChat = selectedChatId ? chats[selectedChatId] : null;

  // --- RENDERIZAÇÃO (UI ARLECCHINO) ---
  return (
    <div className="flex h-screen bg-[#0a0a0a] text-slate-200 font-sans overflow-hidden selection:bg-red-900 selection:text-white">
      
      {/* 1. NAVBAR LATERAL */}
      <nav className="w-16 flex flex-col items-center py-6 bg-[#050505] border-r border-[#1f1f1f] z-20">
        <div className="w-10 h-10 bg-gradient-to-br from-red-900 to-black rounded-lg flex items-center justify-center mb-8 shadow-lg shadow-red-900/20">
           <MessageSquare className="text-white w-6 h-6" />
        </div>
        
        <div className="flex flex-col gap-4 w-full">
           <Button variant="ghost" onClick={() => setActiveTab("active")} className={`w-full rounded-none border-l-4 h-12 ${activeTab === "active" ? "border-red-600 bg-red-900/10 text-red-500" : "border-transparent text-slate-500 hover:text-white"}`} title="Meus Atendimentos">
              <UserCheck className="w-6 h-6" />
           </Button>
           
           <div className="relative w-full">
             <Button variant="ghost" onClick={() => setActiveTab("pending")} className={`w-full rounded-none border-l-4 h-12 ${activeTab === "pending" ? "border-red-600 bg-red-900/10 text-red-500" : "border-transparent text-slate-500 hover:text-white"}`} title="Fila de Espera">
                <Inbox className="w-6 h-6" />
             </Button>
             {Object.values(chats).filter(c => c.status === "pending").length > 0 && (
                <span className="absolute top-2 right-3 w-2.5 h-2.5 bg-red-600 rounded-full animate-pulse border border-[#050505]" />
              )}
           </div>
        </div>

        <div className="mt-auto mb-4">
           <Button variant="ghost" className="text-slate-600 hover:text-red-500 transition-colors" onClick={handleLogout} title="Sair">
              <LogOut className="w-6 h-6" />
           </Button>
        </div>
      </nav>

      {/* 2. LISTA DE CHATS */}
      <div className="w-[350px] flex flex-col bg-[#0f0f0f] border-r border-[#1f1f1f]">
        {/* Header da Lista */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#1f1f1f] bg-[#0f0f0f]">
          <div className="flex flex-col">
            <h2 className="font-bold text-lg tracking-wide text-slate-100">
              {activeTab === "active" ? "Meus Tickets" : "Fila de Espera"}
            </h2>
            <span className="text-[10px] text-slate-500">
              {currentUser ? `Agente: ${currentUser.name}` : "Carregando..."}
            </span>
          </div>
          <span className="text-xs font-mono text-slate-500 bg-[#1a1a1a] px-2 py-1 rounded border border-[#333]">
             {filteredChats.length}
          </span>
        </div>

        {/* Busca */}
        <div className="p-3">
           <div className="relative">
             <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
             <Input placeholder="Buscar conversa..." className="pl-9 bg-[#1a1a1a] border-none text-slate-300 focus-visible:ring-red-900" />
           </div>
        </div>

        {/* Lista Scrollável */}
        <ScrollArea className="flex-1">
           {filteredChats.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-40 opacity-50 mt-10">
                <Inbox className="w-10 h-10 mb-2 stroke-1" />
                <span className="text-sm">Nenhuma conversa aqui.</span>
             </div>
           ) : (
             filteredChats.map(chat => (
               <div 
                 key={chat.id}
                 onClick={() => { if (chat.status === "pending") handleAcceptChat(chat.id); else setSelectedChatId(chat.id); }}
                 className={`
                    flex gap-3 p-4 cursor-pointer border-b border-[#1a1a1a] transition-all hover:bg-[#1a1a1a]
                    ${selectedChatId === chat.id ? "bg-[#1a1a1a] border-l-2 border-l-red-600" : "border-l-2 border-l-transparent"}
                 `}
               >
                  <div className="relative">
                    <Avatar className="h-12 w-12 border border-[#333]">
                      <AvatarImage src={chat.avatar} />
                      <AvatarFallback className="bg-slate-800 text-slate-400">{chat.name.substring(0,2)}</AvatarFallback>
                    </Avatar>
                    {chat.unread > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 rounded-full text-[10px] flex items-center justify-center font-bold border border-[#0f0f0f]">{chat.unread}</span>}
                  </div>
                  
                  <div className="flex-1 overflow-hidden">
                     <div className="flex justify-between items-baseline mb-1">
                        <h4 className="font-medium text-slate-200 truncate text-sm">{chat.name}</h4>
                        <span className="text-[10px] text-slate-600 font-mono">{chat.lastTime}</span>
                     </div>
                     <p className="text-xs text-slate-500 truncate flex items-center gap-1">
                        {chat.isGroup && <span className="text-[9px] bg-slate-800 px-1 py-0.5 rounded text-slate-300 border border-[#333]">Grupo</span>}
                        {chat.lastMessage}
                     </p>
                  </div>
               </div>
             ))
           )}
        </ScrollArea>
      </div>

      {/* 3. ÁREA DE CHAT (MAIN) */}
      <main className="flex-1 flex flex-col bg-[#0a0a0a] relative">
        {activeChat ? (
          <>
            {/* Header do Chat */}
            <header className="h-16 px-6 flex items-center justify-between border-b border-[#1f1f1f] bg-[#0a0a0a]">
               <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border border-[#333]">
                      <AvatarImage src={activeChat.avatar} />
                      <AvatarFallback>C</AvatarFallback>
                  </Avatar>
                  <div>
                     <h3 className="font-bold text-slate-100 text-sm">{activeChat.name}</h3>
                     <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                        <span className="text-xs text-slate-500">Conectado via WhatsApp</span>
                     </div>
                  </div>
               </div>
               
               <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="text-slate-500 hover:text-white"><Phone className="w-5 h-5" /></Button>
                  <Button variant="ghost" size="icon" className="text-slate-500 hover:text-white"><Video className="w-5 h-5" /></Button>
                  <Button variant="ghost" size="icon" className="text-slate-500 hover:text-white"><MoreVertical className="w-5 h-5" /></Button>
               </div>
            </header>

            {/* Mensagens */}
            <ScrollArea className="flex-1 p-6 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#111111] to-[#000000]">
               <div className="flex flex-col gap-4 max-w-4xl mx-auto pb-4">
                  {/* Aviso de Segurança */}
                  <div className="flex justify-center mb-6">
                     <span className="text-[10px] text-[#444] bg-[#111] px-3 py-1 rounded-full border border-[#222] flex items-center gap-1">
                       <LockIcon className="w-3 h-3" /> As mensagens são protegidas com criptografia de ponta a ponta.
                     </span>
                  </div>

                  {activeChat.messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.isMe ? "justify-end" : "justify-start"}`}>
                       <div className={`
                          max-w-[70%] rounded-2xl text-sm shadow-md relative border flex flex-col
                          ${msg.isMe 
                             ? "bg-[#8a1c1c] text-white rounded-tr-none border-red-900 shadow-red-900/10" 
                             : "bg-[#1f1f1f] text-slate-200 rounded-tl-none border-[#333]"}
                       `}>
                          
                          {/* Nome em Grupo (Se não for eu) */}
                          {activeChat.isGroup && !msg.isMe && (
                             <p className="px-4 pt-2 text-[10px] font-bold text-red-400 mb-1">{msg.senderName}</p>
                          )}

                          {/* Imagem (Se houver) */}
                          {msg.type === "image" && msg.mediaUrl && (
                            <div className="p-1">
                              <img src={msg.mediaUrl} alt="Imagem" className="rounded-xl w-full max-w-[300px] object-cover border border-white/10" />
                            </div>
                          )}

                          {/* Texto */}
                          {msg.text && <p className="px-4 py-2 leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                          
                          {/* Hora e Check */}
                          <div className={`flex justify-end items-center gap-1 mt-0 px-4 pb-2 opacity-70`}>
                             <span className="text-[9px] font-mono">{msg.time}</span>
                             {msg.isMe && <CheckCheck className="w-3 h-3 text-white/90" />}
                          </div>
                       </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
               </div>
            </ScrollArea>

            {/* BARRA DE INPUT */}
            <div className="p-4 bg-[#0a0a0a] border-t border-[#1f1f1f] relative">
               
               {/* Painel de Emojis */}
               {showEmoji && (
                 <div className="absolute bottom-20 left-4 z-50 shadow-2xl">
                   <EmojiPicker theme={Theme.DARK} onEmojiClick={onEmojiClick} width={300} height={400} />
                 </div>
               )}

               <div className="max-w-4xl mx-auto flex items-end gap-2 bg-[#141414] p-2 rounded-xl border border-[#2a2a2a] focus-within:border-red-900/50 transition-colors shadow-lg">
                  
                  {/* Botão Emoji */}
                  <Button variant="ghost" size="icon" onClick={() => setShowEmoji(!showEmoji)} className="text-slate-500 hover:text-yellow-400 h-10 w-10 shrink-0 transition-colors">
                     <Smile className="w-5 h-5" />
                  </Button>

                  {/* Input Arquivo (Escondido) */}
                  <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept="image/*" />
                  <Button variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} className="text-slate-500 hover:text-white h-10 w-10 shrink-0 transition-colors">
                     <Paperclip className="w-5 h-5" />
                  </Button>
                  
                  {/* Campo de Texto */}
                  <textarea 
                     value={inputText}
                     onChange={(e) => setInputText(e.target.value)}
                     onKeyDown={(e) => { 
                        if(e.key === 'Enter' && !e.shiftKey) { 
                           e.preventDefault(); 
                           handleSend(); 
                        } 
                     }}
                     placeholder="Digite sua mensagem..."
                     className="w-full bg-transparent border-none text-slate-200 placeholder:text-slate-600 focus:ring-0 resize-none py-2 max-h-32 text-sm scrollbar-hide"
                     rows={1}
                  />

                  {/* Botão Enviar */}
                  <Button onClick={handleSend} size="icon" className={`h-10 w-10 shrink-0 rounded-lg transition-all ${inputText.trim() ? 'bg-[#8a1c1c] hover:bg-[#a62323] text-white shadow-red-900/20 shadow-lg' : 'bg-[#222] text-slate-600'}`}>
                     <Send className="w-5 h-5" />
                  </Button>
               </div>
               
               <div className="text-center mt-2 opacity-30 text-[10px]">
                  Pressione Enter para enviar • Shift + Enter para quebrar linha
               </div>
            </div>
          </>
        ) : (
          /* EMPTY STATE (Tela inicial) */
          <div className="flex-1 flex flex-col items-center justify-center opacity-80 bg-[#0a0a0a]">
             <div className="w-24 h-24 bg-[#141414] rounded-full flex items-center justify-center mb-6 border border-[#222] shadow-[0_0_50px_rgba(138,28,28,0.1)] animate-in zoom-in duration-500">
                <MessageSquare className="w-10 h-10 text-[#8a1c1c]" />
             </div>
             <h1 className="text-2xl font-bold text-slate-200 mb-2 tracking-tight">ChatFlow <span className="text-[#8a1c1c]">PoolEletrica</span></h1>
             <p className="text-slate-500 max-w-sm text-center text-sm px-4">
                Selecione uma conversa na lista ao lado para iniciar o atendimento.
             </p>
             <div className="mt-8 flex gap-4 text-xs text-[#333]">
                <div className="flex items-center gap-1"><LockIcon className="w-3 h-3" /> Seguro</div>
                <div className="flex items-center gap-1"><CheckCheck className="w-3 h-3" /> Rápido</div>
             </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Pequeno helper para o ícone de cadeado
function LockIcon({className}: {className?: string}) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}