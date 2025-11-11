import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { WebhookForm } from '@/components/WebhookForm';
import { Loader2, Plus, Edit2, Trash2, TestTube, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

interface Webhook {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

export default function Webhooks() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedWebhook, setSelectedWebhook] = useState<Webhook | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);

  // Queries
  const { data: webhooksData, isLoading, refetch } = trpc.webhook.list.useQuery();
  const webhooks = webhooksData?.webhooks || [];

  // Mutations
  const createMutation = trpc.webhook.create.useMutation({
    onSuccess: () => {
      toast.success('Webhook criado com sucesso!');
      setIsCreateOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao criar webhook');
    },
  });

  const updateMutation = trpc.webhook.update.useMutation({
    onSuccess: () => {
      toast.success('Webhook atualizado com sucesso!');
      setIsEditOpen(false);
      setSelectedWebhook(null);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao atualizar webhook');
    },
  });

  const deleteMutation = trpc.webhook.delete.useMutation({
    onSuccess: () => {
      toast.success('Webhook deletado com sucesso!');
      setIsDeleteOpen(false);
      setSelectedWebhook(null);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao deletar webhook');
    },
  });

  const testMutation = trpc.webhook.test.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success(`Webhook testado com sucesso! (Status: ${result.statusCode})`);
      } else {
        toast.error(result.error || 'Erro ao testar webhook');
      }
      setTestingId(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Erro ao testar webhook');
      setTestingId(null);
    },
  });

  const handleCreate = async (data: { url: string; events: string[] }) => {
    await createMutation.mutateAsync({
      url: data.url,
      events: data.events as ('job.completed' | 'job.failed')[],
    });
  };

  const handleUpdate = async (data: { url: string; events: string[]; active?: boolean }) => {
    if (!selectedWebhook) return;
    await updateMutation.mutateAsync({
      id: selectedWebhook.id,
      url: data.url,
      events: data.events as ('job.completed' | 'job.failed')[],
      active: data.active,
    });
  };

  const handleDelete = async () => {
    if (!selectedWebhook) return;
    await deleteMutation.mutateAsync({ id: selectedWebhook.id });
  };

  const handleTest = async (webhookId: string) => {
    setTestingId(webhookId);
    await testMutation.mutateAsync({ id: webhookId });
  };

  const handleEdit = (webhook: Webhook) => {
    setSelectedWebhook(webhook);
    setIsEditOpen(true);
  };

  const handleDeleteClick = (webhook: Webhook) => {
    setSelectedWebhook(webhook);
    setIsDeleteOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Webhooks</h1>
            <p className="text-muted-foreground mt-1">
              Gerencie seus webhooks para receber notificações de processamento de vídeos
            </p>
          </div>
          <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Novo Webhook
          </Button>
        </div>

        {/* Info Card */}
        <Card className="p-4 bg-blue-50 border-blue-200">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-900">
              <p className="font-semibold mb-1">Como funcionam os webhooks?</p>
              <p>
                Webhooks são notificações automáticas enviadas para sua URL quando um evento ocorre.
                Você receberá requisições POST com detalhes sobre o processamento de seus vídeos.
              </p>
            </div>
          </div>
        </Card>

        {/* Webhooks List */}
        {webhooks.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="space-y-4">
              <div className="text-muted-foreground">
                <p className="text-lg font-semibold mb-2">Nenhum webhook configurado</p>
                <p>Crie seu primeiro webhook para receber notificações</p>
              </div>
              <Button onClick={() => setIsCreateOpen(true)}>Criar Webhook</Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4">
            {webhooks.map((webhook) => (
              <Card key={webhook.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <code className="text-sm bg-muted px-2 py-1 rounded font-mono break-all">
                        {webhook.url}
                      </code>
                      {webhook.active ? (
                        <Badge variant="default" className="gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Ativo
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Inativo</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-muted-foreground">Eventos:</span>
                      {(webhook.events as string[]).map((event) => (
                        <Badge key={event} variant="outline" className="text-xs">
                          {event === 'job.completed' ? '✓ Concluído' : '✗ Falhou'}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Criado em {new Date(webhook.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTest(webhook.id)}
                      disabled={testingId === webhook.id}
                      className="gap-2"
                    >
                      {testingId === webhook.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <TestTube className="w-4 h-4" />
                      )}
                      Testar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(webhook)}
                      className="gap-2"
                    >
                      <Edit2 className="w-4 h-4" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(webhook)}
                      className="gap-2 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                      Deletar
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Novo Webhook</DialogTitle>
            <DialogDescription>
              Configure um novo webhook para receber notificações de processamento
            </DialogDescription>
          </DialogHeader>
          <WebhookForm
            onSubmit={handleCreate}
            isLoading={createMutation.isPending}
            error={createMutation.error?.message}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Webhook</DialogTitle>
            <DialogDescription>
              Atualize as configurações do seu webhook
            </DialogDescription>
          </DialogHeader>
          {selectedWebhook && (
            <WebhookForm
              initialData={selectedWebhook}
              onSubmit={handleUpdate}
              isLoading={updateMutation.isPending}
              error={updateMutation.error?.message}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Deletar Webhook?</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja deletar este webhook? Esta ação não pode ser desfeita.
          </AlertDialogDescription>
          <div className="flex justify-end gap-2">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deletando...
                </>
              ) : (
                'Deletar'
              )}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
