import makeWASocket, { 
    DisconnectReason, 
    useMultiFileAuthState, 
    fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import path from 'path';
import readline from 'readline';

// Configuração para ler input do terminal (temporário até integrarmos o Next.js)
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text: string) => new Promise<string>((resolve) => rl.question(text, resolve));

export async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState(
        path.resolve(__dirname, '../../sessions/default-session')
    );

    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: true, // Ainda imprime QR por padrão
        browser: ['Ubuntu', 'Chrome', '20.0.04'], // Necessário para Pairing Code
    });

    // --- LÓGICA DE PAIRING CODE (NÚMERO DE TELEFONE) ---
    // Se não houver sessão salva e você quiser conectar via número:
    if (!sock.authState.creds.registered) {
        const method = await question('Escolha o método de conexão:\n1. QR Code\n2. Número de Telefone\nDigite (1 ou 2): ');

        if (method === '2') {
            const phoneNumber = await question('Digite o número do WhatsApp (Ex: 55929XXXXXXXX): ');
            
            // Pequeno delay necessário para o Baileys processar o registro
            setTimeout(async () => {
                try {
                    const code = await sock.requestPairingCode(phoneNumber);
                    console.log(`\n----------------------------`);
                    console.log(`SEU CÓDIGO DE PAREAMENTO: ${code}`);
                    console.log(`----------------------------\n`);
                } catch (error) {
                    console.error("Erro ao solicitar código:", error);
                }
            }, 3000);
        }
    }

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) connectToWhatsApp();
        } else if (connection === 'open') {
            console.log('\n✅ CONECTADO COM SUCESSO AO WHATSAPP!');
        }
    });

    return sock;
}