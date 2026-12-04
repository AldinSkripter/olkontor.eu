import net from 'node:net';

/** Minimaler SMTP-Server (zeilenbasiert) für Tests: nimmt Nachrichten an und sammelt sie im Speicher. */
export function startSmtp(port: number) {
  const messages: string[] = [];
  const server = net.createServer((sock) => {
    let inData = false;
    let msg = '';
    let rest = '';
    sock.write('220 mock ESMTP\r\n');
    sock.on('data', (chunk) => {
      rest += chunk.toString('utf8');
      let idx: number;
      while ((idx = rest.indexOf('\r\n')) >= 0) {
        const line = rest.slice(0, idx);
        rest = rest.slice(idx + 2);
        if (inData) {
          if (line === '.') {
            messages.push(msg);
            msg = '';
            inData = false;
            sock.write('250 OK queued\r\n');
          } else msg += line + '\n';
          continue;
        }
        const cmd = line.slice(0, 4).toUpperCase();
        if (cmd === 'EHLO' || cmd === 'HELO') sock.write('250-mock\r\n250 8BITMIME\r\n');
        else if (cmd === 'MAIL' || cmd === 'RCPT') {
          if (cmd === 'RCPT') msg += `X-RCPT: ${line}\n`;
          sock.write('250 OK\r\n');
        } else if (cmd === 'DATA') {
          inData = true;
          sock.write('354 go\r\n');
        } else if (cmd === 'QUIT') {
          sock.write('221 bye\r\n');
          sock.end();
        } else sock.write('250 OK\r\n');
      }
    });
    sock.on('error', () => undefined);
  });
  return new Promise<{ messages: string[]; close: () => void }>((resolve) =>
    server.listen(port, '127.0.0.1', () => resolve({ messages, close: () => server.close() })),
  );
}
