import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError, apiResponse, responseError } from '../lib/api';
import { shorten } from '../../shared/text.ts';
import { NodGlyph } from './motion';
import { SetupProgress } from './setup-progress';
import { Button, Field, Input, Notice } from './ui';

function FirstRunSetup({ onConnected }: { onConnected(): Promise<boolean> }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api('/api/first-run', {
        method: 'POST',
        body: JSON.stringify(name.trim() ? { name: name.trim() } : {}),
      });
      let connected = await onConnected();
      if (!connected) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        connected = await onConnected();
      }
      if (!connected) throw new Error('The server session could not be opened.');
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 409
          ? 'This instance is already set up. Reload the page to continue.'
          : 'Setup could not be completed. Try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="server-access-page">
      <form
        className="server-access"
        aria-labelledby="first-run-title"
        onSubmit={(event) => void submit(event)}
      >
        <header className="server-access-header">
          <img className="first-run-logo" src="/mjolnir-logo.png" alt="" width={96} height={96} />
          <h1 id="first-run-title">Welcome to Mjolnir</h1>
          <p>Set up this instance and your assistant is ready. No token needed.</p>
        </header>
        <Field label="Display name" hint="Optional. What should your assistant call you?">
          <Input
            name="displayName"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            autoComplete="name"
            disabled={busy}
          />
        </Field>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" disabled={busy}>
          {busy ? 'Setting up…' : 'Get started'}
        </Button>
      </form>
    </main>
  );
}

export function ServerAccess({ onConnected }: { onConnected(): Promise<boolean> }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [firstRun, setFirstRun] = useState<'checking' | 'available' | 'token'>('checking');
  useEffect(() => {
    let current = true;
    api<{ available: boolean }>('/api/first-run', { cache: 'no-store' })
      .then((status) => {
        if (current) setFirstRun(status.available ? 'available' : 'token');
      })
      .catch(() => {
        if (current) setFirstRun('token');
      });
    return () => {
      current = false;
    };
  }, []);
  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !key.trim()) return;
    setBusy(true);
    setError('');
    try {
      const response = await apiResponse('/api/access', {
        method: 'POST',
        redirect: 'error',
        body: JSON.stringify({ key: key.trim() }),
      });
      if (!response.ok) {
        const { message } = await responseError(response);
        setError(
          response.status === 401
            ? 'Check your token and try again.'
            : `Could not connect (HTTP ${response.status}): ${shorten(message, 200)}`,
        );
        return;
      }
      if (!(await onConnected())) throw new Error('The server session could not be opened.');
      setKey('');
    } catch {
      setError('Could not connect. Try again.');
    } finally {
      setBusy(false);
    }
  }
  if (firstRun === 'checking')
    return (
      <main className="server-access-page">
        <SetupProgress title="Opening Mjolnir…" />
      </main>
    );
  if (firstRun === 'available') return <FirstRunSetup onConnected={onConnected} />;
  return (
    <main className="server-access-page">
      <form
        className="server-access"
        aria-labelledby="server-access-title"
        onSubmit={(event) => void connect(event)}
      >
        <header className="server-access-header">
          <NodGlyph size={72} mode="still" />
          <h1 id="server-access-title">Connect to Mjolnir</h1>
          <p>
            This server runs your assistant. Every browser and app you connect to it shares the same
            chats, files and connected apps.
          </p>
        </header>
        <Field
          label="Authentication token"
          hint="On a self-hosted server, find NOD_AUTH_TOKEN in its .env file. For a local source install, use the access link printed when Mjolnir starts."
        >
          <Input
            type="password"
            autoComplete="current-password"
            name="token"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            required
            disabled={busy}
          />
        </Field>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" disabled={busy || !key.trim()}>
          {busy ? 'Connecting…' : 'Connect'}
        </Button>
        <p className="server-access-note">
          Keep this token private. It gives full access to your assistant.{' '}
          <a
            className="ob-link"
            href="https://nod.n8n.io/docs/deploy/self-host/"
            target="_blank"
            rel="noreferrer"
          >
            Read the self-host guide
          </a>
        </p>
      </form>
    </main>
  );
}
