import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, CheckCircle2, Play, TrendingUp, Zap } from "lucide-react";

/**
 * Página de exemplo de fluxo completo com Rumble
 * Mostra como usar a plataforma para processar vídeos do Rumble
 */
export default function RumbleExample() {
  const [rumbleUrl, setRumbleUrl] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: "Colar Link do Rumble",
      description: "Cole o URL do vídeo do Rumble que deseja processar",
      icon: "🔗",
    },
    {
      title: "Buscar Metadados",
      description: "Sistema busca informações do vídeo (título, duração, autor)",
      icon: "📥",
    },
    {
      title: "Analisar Viralidade",
      description: "Análise específica para padrões de sucesso do Rumble",
      icon: "📊",
    },
    {
      title: "Gerar Clipes",
      description: "Criar múltiplos clipes em formato retrato (9:16)",
      icon: "✂️",
    },
    {
      title: "Publicar",
      description: "Publicar clipes em Rumble e outras plataformas",
      icon: "🚀",
    },
  ];

  const handleProcessRumble = async () => {
    if (!rumbleUrl.trim()) return;

    setIsProcessing(true);
    // Simular processamento
    for (let i = 0; i < steps.length; i++) {
      setCurrentStep(i);
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    setIsProcessing(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <span className="text-2xl">🎬</span>
          Exemplo: Processamento de Vídeo do Rumble
        </h1>
        <p className="text-muted-foreground">
          Veja como usar a Dark Clips Platform para transformar vídeos do Rumble em clipes virais
        </p>
      </div>

      {/* Input de URL */}
      <Card>
        <CardHeader>
          <CardTitle>Passo 1: Cole o Link do Rumble</CardTitle>
          <CardDescription>
            Insira o URL de um vídeo do Rumble para começar o processamento
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="https://rumble.com/v123abc-video-title.html"
              value={rumbleUrl}
              onChange={(e) => setRumbleUrl(e.target.value)}
              disabled={isProcessing}
            />
            <Button onClick={handleProcessRumble} disabled={!rumbleUrl.trim() || isProcessing}>
              {isProcessing ? "Processando..." : "Processar"}
            </Button>
          </div>
          <div className="text-sm text-muted-foreground">
            💡 Exemplo: https://rumble.com/v1a2b3c-exemplo-de-video.html
          </div>
        </CardContent>
      </Card>

      {/* Timeline de Processamento */}
      <Card>
        <CardHeader>
          <CardTitle>Fluxo de Processamento</CardTitle>
          <CardDescription>Acompanhe cada etapa do processamento</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {steps.map((step, idx) => (
              <div key={idx} className="flex gap-4">
                {/* Número do passo */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                      idx < currentStep
                        ? "bg-green-500 text-white"
                        : idx === currentStep && isProcessing
                          ? "bg-blue-500 text-white animate-pulse"
                          : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {step.icon}
                  </div>
                  {idx < steps.length - 1 && (
                    <div
                      className={`w-1 h-12 ${
                        idx < currentStep ? "bg-green-500" : "bg-secondary"
                      }`}
                    />
                  )}
                </div>

                {/* Conteúdo do passo */}
                <div className="flex-1 pt-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{step.title}</h3>
                    {idx < currentStep && (
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    )}
                    {idx === currentStep && isProcessing && (
                      <div className="w-4 h-4 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Resultados (mostrar após processamento) */}
      {currentStep === steps.length - 1 && !isProcessing && (
        <Tabs defaultValue="metadata" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="metadata">Metadados</TabsTrigger>
            <TabsTrigger value="analysis">Análise</TabsTrigger>
            <TabsTrigger value="clips">Clipes</TabsTrigger>
            <TabsTrigger value="publish">Publicação</TabsTrigger>
          </TabsList>

          {/* Aba de Metadados */}
          <TabsContent value="metadata">
            <Card>
              <CardHeader>
                <CardTitle>Metadados do Vídeo</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Título</p>
                    <p className="font-semibold">Exemplo de Vídeo do Rumble</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Autor</p>
                    <p className="font-semibold">Criador de Conteúdo</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Duração</p>
                    <p className="font-semibold">8 minutos</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Views</p>
                    <p className="font-semibold">15,000</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Descrição</p>
                  <p className="text-sm">Este é um exemplo de vídeo hospedado no Rumble</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba de Análise */}
          <TabsContent value="analysis">
            <Card>
              <CardHeader>
                <CardTitle>Análise de Viralidade para Rumble</CardTitle>
                <CardDescription>
                  Fatores específicos que influenciam viralidade no Rumble
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Score Principal */}
                <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">Score Rumble</span>
                    <span className="text-2xl font-bold text-blue-500">78</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: "78%" }} />
                  </div>
                </div>

                {/* Fatores */}
                <div className="space-y-3">
                  {[
                    { name: "Relevância Política", score: 85 },
                    { name: "Nível de Controvérsia", score: 80 },
                    { name: "Engajamento Comunitário", score: 75 },
                    { name: "Credibilidade do Autor", score: 70 },
                    { name: "Compartilhabilidade", score: 68 },
                  ].map((factor) => (
                    <div key={factor.name} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{factor.name}</span>
                        <span className="font-semibold">{factor.score}</span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-1.5">
                        <div
                          className="bg-green-500 h-1.5 rounded-full"
                          style={{ width: `${factor.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recomendações */}
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <p className="text-sm font-semibold text-amber-600 dark:text-amber-400 mb-2">
                    Recomendações
                  </p>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Adicione contexto político ou de atualidades</li>
                    <li>• Estabeleça credibilidade citando fontes</li>
                    <li>• Incentive comentários e discussão</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba de Clipes */}
          <TabsContent value="clips">
            <Card>
              <CardHeader>
                <CardTitle>Clipes Gerados</CardTitle>
                <CardDescription>5 clipes em formato retrato (9:16)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <div key={idx} className="border rounded-lg overflow-hidden">
                      <div className="aspect-[9/16] bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
                        <div className="text-center">
                          <Play className="w-12 h-12 mx-auto text-white/50 mb-2" />
                          <p className="text-sm text-white/70">Clipe {idx}</p>
                        </div>
                      </div>
                      <div className="p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">Score: 82</span>
                          <Badge variant="secondary">Trending</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Momento viral detectado
                        </p>
                        <Button size="sm" className="w-full">
                          Visualizar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba de Publicação */}
          <TabsContent value="publish">
            <Card>
              <CardHeader>
                <CardTitle>Estratégia de Publicação</CardTitle>
                <CardDescription>Recomendações de publicação por plataforma</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  {
                    platform: "Rumble",
                    score: 78,
                    recommendation: "Prioridade Alta",
                    reason: "Excelente para conteúdo político/controverso",
                  },
                  {
                    platform: "TikTok",
                    score: 72,
                    recommendation: "Prioridade Alta",
                    reason: "Bom alcance geral",
                  },
                  {
                    platform: "YouTube Shorts",
                    score: 68,
                    recommendation: "Prioridade Média",
                    reason: "Bom para conteúdo educacional",
                  },
                  {
                    platform: "Instagram Reels",
                    score: 65,
                    recommendation: "Prioridade Média",
                    reason: "Bom para conteúdo visual",
                  },
                ].map((item) => (
                  <div key={item.platform} className="p-4 border rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold">{item.platform}</h4>
                      <Badge variant="outline">{item.recommendation}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-secondary rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full"
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold">{item.score}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.reason}</p>
                    <Button size="sm" className="w-full mt-2">
                      Publicar em {item.platform}
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Dicas e Boas Práticas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            Dicas para Sucesso no Rumble
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: "Conteúdo Relevante",
                description: "Foque em tópicos de atualidade e interesse da comunidade",
              },
              {
                title: "Credibilidade",
                description: "Cite fontes confiáveis e estabeleça autoridade",
              },
              {
                title: "Engajamento",
                description: "Incentive comentários e discussão nos clipes",
              },
              {
                title: "Qualidade",
                description: "Mantenha alta qualidade visual e de áudio",
              },
              {
                title: "Consistência",
                description: "Publique regularmente para manter a audiência",
              },
              {
                title: "Comunidade",
                description: "Responda comentários e construa relacionamento",
              },
            ].map((tip, idx) => (
              <div key={idx} className="p-3 border rounded-lg">
                <p className="font-semibold text-sm mb-1">{tip.title}</p>
                <p className="text-xs text-muted-foreground">{tip.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
