# 🎭 ChatFlow CRM (Arlecchino Edition)

> Um sistema de CRM Multi-Agente para WhatsApp, com interface inspirada em "The Knave" (Genshin Impact) e funcionalidades de atendimento em tempo real.

![Status](https://img.shields.io/badge/Status-Em_Desenvolvimento-red)
![WhatsApp](https://img.shields.io/badge/API-Baileys-green)

## 📸 Sobre o Projeto

O **ChatFlow** é uma solução completa para gerenciamento de atendimento via WhatsApp. Diferente do WhatsApp Web comum, ele permite:
- **Múltiplos Agentes:** Várias pessoas atendendo o mesmo número.
- **Fila de Espera:** Separação automática entre "Novos Clientes" e "Em Atendimento".
- **Persistência de Dados:** Histórico salvo em banco de dados SQL.
- **Identidade Visual Personalizada:** Interface moderna em Dark Mode com tons Carmesim (Arlecchino).

## 🚀 Tecnologias Utilizadas

Este projeto opera em arquitetura **Monorepo** (TurboRepo) dividida em:

### 🎨 Frontend (Web)
- **Next.js 14** (App Router)
- **TailwindCSS** (Estilização avançada)
- **Socket.io Client** (Comunicação Real-Time)
- **Shadcn/UI** (Componentes de Interface)
- **Emoji Picker & File Handling**

### 🧠 Backend (Server)
- **Node.js & Express**
- **Baileys** (Biblioteca Socket para WhatsApp)
- **Socket.io Server** (Websockets)
- **Prisma ORM** (Gerenciamento de Banco de Dados)
- **PostgreSQL** (Banco de Dados)

## ⚙️ Funcionalidades

- [x] **Conexão via QR Code ou Código de Pareamento**
- [x] **Login e Autenticação de Agentes**
- [x] **Dashboard em Tempo Real** (Sem refresh)
- [x] **Separação de Chats:** Aba "Fila de Espera" e "Meus Tickets"
- [x] **Suporte a Grupos** (Identifica nome do grupo e quem enviou a mensagem)
- [x] **Envio de Emojis e Identificação de Mídia**
- [x] **Banco de Dados Persistente** (Histórico não se perde ao reiniciar)

## 🛠️ Como Rodar Localmente

### Pré-requisitos
- Node.js (v18+)
- PostgreSQL Rodando
- NPM ou Yarn

### Passo a Passo

1. **Clone o repositório**
   ```bash
   git clone [https://github.com/seu-usuario/chatflow-crm.git](https://github.com/seu-usuario/chatflow-crm.git)