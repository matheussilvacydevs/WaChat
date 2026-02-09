"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  Send, Search, MoreVertical, Phone, Video, 
  Inbox, UserCheck, MessageSquare, LogOut, Paperclip, CheckCheck 
} from "lucide-react";
import { io } from "socket.io-client";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// Conecta Socket
const socket = io("http://localhost:3001");

type Message = {
  id: string;
  chatId: string;
  chatName: string;   // Nome do Grupo ou da Pessoa
  senderName: string; // Quem enviou a mensagem específica
  text: string;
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
  const [activeTab, setActiveTab] = useState<"pending" | "active">("active");
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [chats, setChats] = useState<Record<string, Chat>>({});
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Escuta novas mensagens
    socket.on("new_message", (msg: Message) => {
      setChats((prev) => {
        const chatId = msg.chatId;
        const currentChat = prev[chatId];
        
        // Se eu mandei (isMe), vai direto pra Active. Se é nova de outro, vai pra Pending (Fila).
        // Se já existe, mantém o status atual.
        const status = currentChat ? currentChat.status : (msg.isMe ? "active" : "pending");

        const updatedChat: Chat = {
          id: chatId,
          // A MÁGICA: Se for grupo, usa o chatName que vem do back (ex: "Grupo TI"). 
          // Se for PV e não sou eu, usa o chatName (ex: "Matheus").
          name: currentChat?.name || (msg.isMe ? msg.chatName : msg.chatName), 
          avatar: msg.avatar || currentChat?.avatar || "",
          lastMessage: msg.text,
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, selectedChatId]);

  const handleSend = () => {
    if (!inputText.trim() || !selectedChatId) return;
    
    // 1. ENVIA PRO SERVIDOR (Agora funciona!)
    socket.emit("send_message", { chatId: selectedChatId, text: inputText });
    
    // 2. Limpa o input (não adicionamos a msg manualmente aqui, esperamos o servidor devolver via new_message)
    setInputText("");
  };

  const handleAcceptChat = (chatId: string) => {
    setChats(prev => ({
      ...prev,
      [chatId]: { ...prev[chatId], status: "active", unread: 0 }
    }));
    setSelectedChatId(chatId);
    setActiveTab("active");
  };

  const filteredChats = Object.values(chats)
    .filter(c => c.status === activeTab)
    .sort((a, b) => b.lastTime.localeCompare(a.lastTime));

  const activeChat = selectedChatId ? chats[selectedChatId] : null;

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-slate-200 font-sans overflow-hidden selection:bg-red-900 selection:text-white">
      
      {/* 1. NAVBAR LATERAL */}
      <nav className="w-16 flex flex-col items-center py-6 bg-[#050505] border-r border-[#1f1f1f] z-20">
        <div className="w-10 h-10 bg-gradient-to-br from-red-900 to-black rounded-lg flex items-center justify-center mb-8 shadow-lg shadow-red-900/20">
           <MessageSquare className="text-white w-6 h-6" />
        </div>
        
        <div className="flex flex-col gap-4 w-full">
           <Button variant="ghost" onClick={() => setActiveTab("active")} className={`w-full rounded-none border-l-4 h-12 ${activeTab === "active" ? "border-red-600 bg-red-900/10 text-red-500" : "border-transparent text-slate-500 hover:text-white"}`}>
              <UserCheck className="w-6 h-6" />
           </Button>
           <Button variant="ghost" onClick={() => setActiveTab("pending")} className={`w-full rounded-none border-l-4 h-12 ${activeTab === "pending" ? "border-red-600 bg-red-900/10 text-red-500" : "border-transparent text-slate-500 hover:text-white"}`}>
              <Inbox className="w-6 h-6" />
              {Object.values(chats).filter(c => c.status === "pending").length > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-600 rounded-full animate-pulse" />
              )}
           </Button>
        </div>

        <div className="mt-auto mb-4">
           <Button variant="ghost" className="text-slate-600 hover:text-red-500" onClick={() => router.push("/")}>
              <LogOut className="w-6 h-6" />
           </Button>
        </div>
      </nav>

      {/* 2. LISTA DE CHATS */}
      <div className="w-[350px] flex flex-col bg-[#0f0f0f] border-r border-[#1f1f1f]">
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#1f1f1f] bg-[#0f0f0f]">
          <h2 className="font-bold text-lg tracking-wide text-slate-100">
            {activeTab === "active" ? "Meus Tickets" : "Fila de Espera"}
          </h2>
          <span className="text-xs font-mono text-slate-500 bg-[#1a1a1a] px-2 py-1 rounded">
             {filteredChats.length}
          </span>
        </div>

        <div className="p-3">
           <div className="relative">
             <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
             <Input placeholder="Buscar conversa..." className="pl-9 bg-[#1a1a1a] border-none text-slate-300" />
           </div>
        </div>

        <ScrollArea className="flex-1">
           {filteredChats.map(chat => (
               <div 
                 key={chat.id}
                 onClick={() => {
                    if (chat.status === "pending") handleAcceptChat(chat.id);
                    else setSelectedChatId(chat.id);
                 }}
                 className={`
                    flex gap-3 p-4 cursor-pointer border-b border-[#1a1a1a] transition-all hover:bg-[#1a1a1a]
                    ${selectedChatId === chat.id ? "bg-[#1a1a1a] border-l-2 border-l-red-600" : "border-l-2 border-l-transparent"}
                 `}
               >
                  <div className="relative">
                    <Avatar>
                      <AvatarImage src={chat.avatar} />
                      <AvatarFallback className="bg-slate-800">{chat.name.substring(0,2)}</AvatarFallback>
                    </Avatar>
                    {chat.unread > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 rounded-full text-[10px] flex items-center justify-center font-bold">{chat.unread}</span>}
                  </div>
                  
                  <div className="flex-1 overflow-hidden">
                     <div className="flex justify-between items-baseline mb-1">
                        <h4 className="font-medium text-slate-200 truncate">{chat.name}</h4>
                        <span className="text-[10px] text-slate-600 font-mono">{chat.lastTime}</span>
                     </div>
                     <p className="text-xs text-slate-500 truncate flex items-center gap-1">
                        {chat.isGroup && <span className="text-[10px] bg-slate-800 px-1 rounded text-slate-400">Grupo</span>}
                        {chat.lastMessage}
                     </p>
                  </div>
               </div>
           ))}
        </ScrollArea>
      </div>

      {/* 3. ÁREA DE CHAT */}
      <main className="flex-1 flex flex-col bg-[#0a0a0a] relative">
        {activeChat ? (
          <>
            <header className="h-16 px-6 flex items-center justify-between border-b border-[#1f1f1f] bg-[#0a0a0a]">
               <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9 border border-[#1f1f1f]">
                      <AvatarImage src={activeChat.avatar} />
                      <AvatarFallback>C</AvatarFallback>
                  </Avatar>
                  <div>
                     <h3 className="font-bold text-slate-100">{activeChat.name}</h3>
                     <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        <span className="text-xs text-slate-500">Conectado</span>
                     </div>
                  </div>
               </div>
            </header>

            <ScrollArea className="flex-1 p-6 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#111111] to-[#000000]">
               <div className="flex flex-col gap-4 max-w-4xl mx-auto">
                  {activeChat.messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.isMe ? "justify-end" : "justify-start"}`}>
                       <div className={`
                          max-w-[70%] px-4 py-2 rounded-2xl text-sm shadow-md relative border
                          ${msg.isMe 
                             ? "bg-[#8a1c1c] text-white rounded-tr-none border-red-900" 
                             : "bg-[#1f1f1f] text-slate-200 rounded-tl-none border-[#333]"}
                       `}>
                          {/* SE FOR GRUPO E NÃO FOR EU, MOSTRA O NOME DE QUEM MANDOU */}
                          {activeChat.isGroup && !msg.isMe && (
                             <p className="text-[10px] font-bold text-red-400 mb-1">{msg.senderName}</p>
                          )}
                          
                          <p className="leading-relaxed">{msg.text}</p>
                          <div className="flex justify-end items-center gap-1 mt-1 opacity-70">
                             <span className="text-[10px]">{msg.time}</span>
                             {msg.isMe && <CheckCheck className="w-3 h-3 text-white/80" />}
                          </div>
                       </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
               </div>
            </ScrollArea>

            <div className="p-4 bg-[#0a0a0a] border-t border-[#1f1f1f]">
               <div className="max-w-4xl mx-auto flex items-end gap-2 bg-[#141414] p-2 rounded-xl border border-[#2a2a2a] focus-within:border-red-900/50 transition-colors">
                  <textarea 
                     value={inputText}
                     onChange={(e) => setInputText(e.target.value)}
                     onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                     placeholder="Digite sua mensagem..."
                     className="w-full bg-transparent border-none text-slate-200 placeholder:text-slate-600 focus:ring-0 resize-none py-2 max-h-32 text-sm"
                     rows={1}
                  />
                  <Button onClick={handleSend} size="icon" className={`h-10 w-10 shrink-0 rounded-lg transition-all ${inputText.trim() ? 'bg-[#8a1c1c] hover:bg-[#a62323] text-white' : 'bg-[#222] text-slate-600'}`}>
                     <Send className="w-5 h-5" />
                  </Button>
               </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center opacity-80">
             <div className="w-24 h-24 bg-[#141414] rounded-full flex items-center justify-center mb-6 border border-[#222]">
                <MessageSquare className="w-10 h-10 text-[#8a1c1c]" />
             </div>
             <p className="text-slate-500">Selecione uma conversa para começar.</p>
          </div>
        )}
      </main>
    </div>
  );
}