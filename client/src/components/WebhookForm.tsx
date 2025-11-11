import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card } from '@/components/ui/card';
import { AlertCircle, Loader2 } from 'lucide-react';

interface WebhookFormProps {
  initialData?: {
    id: string;
    url: string;
    events: string[];
    active: boolean;
  };
  onSubmit: (data: { url: string; events: string[]; active?: boolean }) => Promise<void>;
  isLoading?: boolean;
  error?: string;
}

export function WebhookForm({ initialData, onSubmit, isLoading = false, error }: WebhookFormProps) {
  const [url, setUrl] = useState(initialData?.url || '');
  const [events, setEvents] = useState<string[]>(initialData?.events || ['job.completed']);
  const [active, setActive] = useState(initialData?.active !== false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    // Validar URL
    try {
      new URL(url);
    } catch {
      setLocalError('URL inválida. Use https://exemplo.com');
      return;
    }

    // Validar eventos
    if (events.length === 0) {
      setLocalError('Selecione pelo menos um evento');
      return;
    }

    try {
      await onSubmit({ url, events, active });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Erro ao salvar webhook');
    }
  };

  return (
    <Card className="p-6 w-full max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* URL Input */}
        <div className="space-y-2">
          <Label htmlFor="webhook-url">URL do Webhook</Label>
          <Input
            id="webhook-url"
            type="url"
            placeholder="https://exemplo.com/webhooks/clips"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={isLoading}
            required
          />
          <p className="text-sm text-muted-foreground">
            A URL deve ser acessível publicamente e aceitar requisições POST
          </p>
        </div>

        {/* Events Selection */}
        <div className="space-y-3">
          <Label>Eventos para Notificar</Label>
          <div className="space-y-2">
            {[
              { id: 'job.completed', label: 'Processamento Concluído' },
              { id: 'job.failed', label: 'Processamento Falhou' },
            ].map((event) => (
              <div key={event.id} className="flex items-center space-x-2">
                <Checkbox
                  id={event.id}
                  checked={events.includes(event.id)}
                  onCheckedChange={(checked: boolean) => {
                    if (checked) {
                      setEvents([...events, event.id]);
                    } else {
                      setEvents(events.filter((e) => e !== event.id));
                    }
                  }}
                  disabled={isLoading}
                />
                <Label htmlFor={event.id} className="cursor-pointer font-normal">
                  {event.label}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Active Toggle */}
        {initialData && (
          <div className="flex items-center space-x-2">
            <Checkbox
              id="active"
              checked={active}
              onCheckedChange={(checked: boolean) => setActive(checked)}
              disabled={isLoading}
            />
            <Label htmlFor="active" className="cursor-pointer font-normal">
              Webhook ativo
            </Label>
          </div>
        )}

        {/* Error Message */}
        {(error || localError) && (
          <div className="flex items-start space-x-3 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error || localError}</p>
          </div>
        )}

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Salvando...
            </>
          ) : (
            initialData ? 'Atualizar Webhook' : 'Criar Webhook'
          )}
        </Button>
      </form>
    </Card>
  );
}
