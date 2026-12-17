import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import type { RoomView } from '../../shared/types';
import { Dialog } from './Dialog';

export function Share({ room, onClose }: { room: RoomView; onClose: () => void }) {
  const url = `${window.location.origin}/sala/${room.code}`;
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const message = `Vem jogar bingo na sala "${room.name}": ${url}`;
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: '#1a0329', light: '#fff3d6' } }).then(setQr);
  }, [url]);

  async function send() {
    if (!navigator.share) {
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noreferrer');
      return;
    }
    await navigator.share({ text: message }).catch(() => undefined);
  }

  async function copy() {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
    } else {
      input.current!.select();
      document.execCommand('copy');
    }
    setCopied(true);
  }

  return (
    <Dialog title="Chamar a turma" onClose={onClose}>
      <div className="form">
        {qr && <img className="qr" src={qr} alt="QR code com o link da sala" />}
        {local && (
          <p className="notice">
            Este link só abre neste computador. Para convidar outros celulares, abra o Bingatriz pelo endereço
            IP desta máquina.
          </p>
        )}
        <input ref={input} aria-label="Link da sala" value={url} readOnly />
        <button className="button" onClick={send}>
          {'share' in navigator ? 'Enviar convite' : 'Mandar no WhatsApp'}
        </button>
        <div className="pair">
          <button className="button ghost" onClick={onClose}>
            Fechar
          </button>
          <button className="button secondary" onClick={copy}>
            {copied ? 'Link copiado' : 'Copiar link'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
