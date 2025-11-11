import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { getLoginUrl, APP_LOGO, APP_TITLE } from "@/const";
import { Upload, BarChart3, Settings, LogOut, Loader2, Link } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Input } from "@/components/ui/input";
import SocialAuthModal, { PlatformCredentials } from "@/components/SocialAuthModal";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Home() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Dark Clips Platform</h1>
            <p className="text-muted-foreground mt-1">
              Transforme vídeos longos em clipes curtos e monetizáveis
            </p>
          </div>
          <Button variant="outline" onClick={logout}>
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="videos">Vídeos</TabsTrigger>
            <TabsTrigger value="settings">Configurações</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-4">
            <DashboardStats />
          </TabsContent>

          <TabsContent value="videos" className="space-y-4">
            <VideoManagement />
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <SettingsPanel />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}

function DashboardStats() {
  const { data: stats, isLoading } = trpc.stats.overview.useQuery();

  if (isLoading) {
    return <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>;
  }

  if (!stats) {
    return <div className="text-center py-8 text-muted-foreground">Nenhum dado disponível</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Total de Vídeos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalVideos}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Processados com sucesso
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Total de Clipes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalClips}</div>
          <p className="text-xs text-muted-foreground mt-1">
            {stats.processing} em processamento
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Taxa de Sucesso
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.successRate}%</div>
          <p className="text-xs text-muted-foreground mt-1">
            Clipes completados
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Plano Atual
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold capitalize">Premium</div>
          <p className="text-xs text-muted-foreground mt-1">
            Acesso completo ilimitado
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function VideoManagement() {
  const { data: videos, isLoading } = trpc.video.list.useQuery();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [videoLink, setVideoLink] = useState("");
  const [linkProcessing, setLinkProcessing] = useState(false);
  const processVideoMutation = trpc.linkProcessing.processVideoFromLink.useMutation();

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadProgress(10);
    // Simular upload
    setTimeout(() => setUploadProgress(100), 2000);
  };

  const handleProcessLink = async () => {
    if (!videoLink.trim()) return;
    setLinkProcessing(true);
    try {
      const result = await processVideoMutation.mutateAsync({
        url: videoLink,
        numberOfClips: 5,
        clipsFormat: "vertical",
      });
      
      toast.success(`Processamento concluído!`, {
        description: `${result.clipsGenerated.length} clipes gerados em ${result.processingTime.toFixed(1)}s`,
      });
      
      console.log("Resultado do processamento:", result);
      setVideoLink("");
    } catch (error) {
      console.error("Erro ao processar link:", error);
      toast.error("Erro ao processar vídeo", {
        description: error instanceof Error ? error.message : "Tente novamente",
      });
    } finally {
      setLinkProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Fazer Upload de Vídeo</CardTitle>
          <CardDescription>
            Selecione um vídeo do seu computador ou forneça um link
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-accent transition">
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="font-medium">Clique para selecionar ou arraste um arquivo</p>
              <p className="text-sm text-muted-foreground">MP4, MOV, WebM até 2GB</p>
              <input
                type="file"
                accept="video/*"
                onChange={handleUpload}
                className="hidden"
                id="video-upload"
              />
              <label htmlFor="video-upload" className="cursor-pointer">
                <Button variant="outline" className="mt-4" asChild>
                  <span>Selecionar Arquivo</span>
                </Button>
              </label>
            </div>

            {uploadProgress > 0 && uploadProgress < 100 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Enviando...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Ou</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Colar Link de Vídeo</label>
              <div className="flex gap-2">
                <Input
                  placeholder="https://www.youtube.com/watch?v=... ou outro link"
                  value={videoLink}
                  onChange={(e) => setVideoLink(e.target.value)}
                  disabled={linkProcessing}
                />
                <Button
                  onClick={handleProcessLink}
                  disabled={!videoLink.trim() || linkProcessing}
                  className="whitespace-nowrap"
                >
                  {linkProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Link className="w-4 h-4 mr-2" />
                      Processar
                    </>
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                YouTube, Vimeo, Google Drive, TikTok e Instagram suportados
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vídeos Recentes</CardTitle>
          <CardDescription>Seus últimos uploads</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            </div>
          ) : videos && videos.length > 0 ? (
            <div className="space-y-2">
              {videos.map((video) => (
                <div
                  key={video.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent transition"
                >
                  <div className="flex-1">
                    <p className="font-medium">{video.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {video.duration ? `${Math.round(video.duration / 60)} min` : "Duração desconhecida"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-1 rounded-full bg-secondary">
                      {video.transcriptionStatus}
                    </span>
                    <Button variant="ghost" size="sm">Ver Detalhes</Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              Nenhum vídeo ainda. Comece fazendo upload!
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsPanel() {
  const [connectedPlatforms, setConnectedPlatforms] = useState<Record<string, boolean>>({
    YouTube: false,
    TikTok: false,
    Instagram: false,
    Rumble: false,
  });
  const [selectedPlatform, setSelectedPlatform] = useState<"YouTube" | "TikTok" | "Instagram" | "Rumble" | null>(null);

  const handleConnect = async (credentials: PlatformCredentials) => {
    setConnectedPlatforms((prev) => ({
      ...prev,
      [credentials.platform]: true,
    }));
  };

  return (
    <>
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Integrações com Redes Sociais</CardTitle>
          <CardDescription>
            Conecte suas contas de YouTube, TikTok, Instagram e Rumble
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(["YouTube", "TikTok", "Instagram", "Rumble"] as const).map((platform) => {
              const isConnected = connectedPlatforms[platform];
              return (
                <div key={platform} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{platform}</p>
                    <p className={`text-sm ${isConnected ? "text-green-600" : "text-muted-foreground"}`}>
                      {isConnected ? "Conectado" : "Não conectado"}
                    </p>
                  </div>
                  <Button
                    variant={isConnected ? "outline" : "default"}
                    size="sm"
                    onClick={() => setSelectedPlatform(platform)}
                  >
                    {isConnected ? "Reconectar" : "Conectar"}
                  </Button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configurações de Marca</CardTitle>
          <CardDescription>
            Personalize cores, fontes e logotipo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full">
            <Settings className="w-4 h-4 mr-2" />
            Gerenciar Templates
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Plano e Faturamento</CardTitle>
          <CardDescription>
            Gerencie sua assinatura
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full">
            <BarChart3 className="w-4 h-4 mr-2" />
            Upgrade para Plano Pro
          </Button>
        </CardContent>
      </Card>
    </div>

    {selectedPlatform && (
      <SocialAuthModal
        platform={selectedPlatform}
        open={!!selectedPlatform}
        onOpenChange={(open) => !open && setSelectedPlatform(null)}
        onConnect={handleConnect}
      />
    )}
    </>
  );
}

function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      <nav className="border-b border-slate-700 bg-slate-900/50 backdrop-blur">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            {APP_LOGO && <img src={APP_LOGO} alt="Logo" className="w-8 h-8" />}
            <span className="text-xl font-bold">{APP_TITLE}</span>
          </div>
          <Button asChild>
            <a href={getLoginUrl()}>Entrar</a>
          </Button>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-20">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <h1 className="text-5xl md:text-6xl font-bold">
              Transforme Vídeos Longos em Clipes Virais
            </h1>
            <p className="text-xl text-slate-300">
              Automatize a criação de clipes curtos e monetizáveis para YouTube Shorts, TikTok, Instagram e Rumble.
              Processamento ilimitado, sem marca d'água, com análise de viralidade e publicação automática.
            </p>
            <div className="inline-block bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-full text-sm font-semibold">
              ✨ Versão Ilimitada Premium
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 my-12">
            <FeatureCard
              icon="🌟"
              title="Processamento Ilimitado"
              description="Sem restrições de minutos ou clipes por mês"
            />
            <FeatureCard
              icon="🎨"
              title="Sem Marca d'Água"
              description="Todos os clipes são publicados sem marca d'Água"
            />
            <FeatureCard
              icon="🚀"
              title="Publicação Multi-Plataforma"
              description="YouTube, TikTok, Instagram e Rumble"
            />
            <FeatureCard
              icon="🎬"
              title="Reframe Automático 9:16"
              description="Detecção de rosto e centralização automática"
            />
            <FeatureCard
              icon="📊"
              title="Análise de Viralidade"
              description="Score detalhado com 10 fatores de sucesso"
            />
            <FeatureCard
              icon="⚡"
              title="Processamento em Tempo Real"
              description="Gere clipes em minutos, não em horas"
            />
          </div>

          <div className="flex gap-3 justify-center">
            <Button size="lg" asChild className="text-base h-12">
              <a href={getLoginUrl()}>Começar Gratuitamente</a>
            </Button>
            <Button size="lg" variant="outline" asChild className="text-base h-12">
              <a href="/clips">Gerar Clipes Agora</a>
            </Button>
          </div>

          <p className="text-sm text-slate-400">
            Versão Premium com acesso completo a todas as funcionalidades
          </p>
        </div>
      </main>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 hover:border-slate-600 transition">
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-slate-400">{description}</p>
    </div>
  );
}
