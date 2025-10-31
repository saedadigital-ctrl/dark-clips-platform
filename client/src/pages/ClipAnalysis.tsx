import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Download, Share2, BarChart3, Zap } from "lucide-react";
import ViralityScoreCard from "@/components/ViralityScoreCard";
import ViralityRadarChart from "@/components/ViralityRadarChart";
import type { DetailedViralityAnalysis } from "../../../server/services/detailedViralityAnalysis";

/**
 * Página de análise detalhada de clipes
 * Mostra breakdown completo de viralidade com gráficos e recomendações
 */
export default function ClipAnalysis() {
  // Mock data para demonstração
  const mockAnalysis: DetailedViralityAnalysis = {
    clipId: "clip_123456",
    overallScore: 78,
    confidence: 0.92,
    factors: [
      {
        name: "Hook Strength",
        score: 85,
        weight: 0.15,
        contribution: 12.75,
        description: "Força do gancho nos primeiros 3 segundos",
        status: "excellent",
      },
      {
        name: "Pacing & Transitions",
        score: 72,
        weight: 0.12,
        contribution: 8.64,
        description: "Velocidade de cortes e transições",
        status: "good",
        recommendation: "Aumente o ritmo com cortes mais rápidos",
      },
      {
        name: "Visual Appeal",
        score: 80,
        weight: 0.10,
        contribution: 8.0,
        description: "Qualidade visual e composição",
        status: "excellent",
      },
      {
        name: "Audio Quality",
        score: 75,
        weight: 0.08,
        contribution: 6.0,
        description: "Qualidade do áudio e música",
        status: "good",
      },
      {
        name: "Emotional Impact",
        score: 88,
        weight: 0.12,
        contribution: 10.56,
        description: "Impacto emocional (riso, surpresa, inspiração)",
        status: "excellent",
      },
      {
        name: "Story Arc",
        score: 70,
        weight: 0.10,
        contribution: 7.0,
        description: "Estrutura narrativa e resolução",
        status: "good",
        recommendation: "Crie uma estrutura clara: setup → conflito → resolução",
      },
      {
        name: "Text & Captions",
        score: 65,
        weight: 0.08,
        contribution: 5.2,
        description: "Qualidade de legendas e textos",
        status: "fair",
        recommendation: "Adicione legendas dinâmicas e bem posicionadas",
      },
      {
        name: "Trending Elements",
        score: 82,
        weight: 0.10,
        contribution: 8.2,
        description: "Uso de sons, hashtags e trends atuais",
        status: "excellent",
      },
      {
        name: "Audience Relevance",
        score: 76,
        weight: 0.08,
        contribution: 6.08,
        description: "Relevância para o público-alvo",
        status: "good",
      },
      {
        name: "Call-to-Action",
        score: 68,
        weight: 0.07,
        contribution: 4.76,
        description: "Clareza e efetividade do CTA",
        status: "fair",
        recommendation: "Adicione um CTA claro (comentar, compartilhar, inscrever)",
      },
    ],
    platformComparison: [
      {
        platform: "TikTok",
        percentageMatch: 82,
        strengths: ["Hook Strength", "Emotional Impact", "Trending Elements"],
        weaknesses: ["Text & Captions", "Call-to-Action"],
      },
      {
        platform: "YouTube Shorts",
        percentageMatch: 76,
        strengths: ["Visual Appeal", "Story Arc", "Emotional Impact"],
        weaknesses: ["Pacing & Transitions", "Text & Captions"],
      },
      {
        platform: "Instagram Reels",
        percentageMatch: 79,
        strengths: ["Visual Appeal", "Trending Elements", "Emotional Impact"],
        weaknesses: ["Story Arc", "Call-to-Action"],
      },
    ],
    topRecommendations: [
      "Melhore as legendas com animações e melhor posicionamento",
      "Adicione um CTA mais claro e chamativo no final",
      "Aumente o ritmo das transições para manter o engajamento",
    ],
    estimatedViews: 250000,
    estimatedEngagementRate: 0.78,
    viralityTier: "trending",
  };

  const [selectedClip] = useState(mockAnalysis);
  const [showComparison] = useState(false);

  const handleExportPDF = () => {
    // TODO: Implementar export para PDF
    console.log("Exportando relatório em PDF...");
  };

  const handleShare = () => {
    // TODO: Implementar compartilhamento
    console.log("Compartilhando análise...");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Análise de Clipe</h1>
          <p className="text-muted-foreground mt-1">
            Breakdown detalhado de viralidade e recomendações de otimização
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportPDF}>
            <Download className="w-4 h-4 mr-2" />
            Exportar PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="w-4 h-4 mr-2" />
            Compartilhar
          </Button>
        </div>
      </div>

      {/* Tabs principais */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="factors">Fatores</TabsTrigger>
          <TabsTrigger value="radar">Radar</TabsTrigger>
          <TabsTrigger value="comparison">Comparação</TabsTrigger>
        </TabsList>

        {/* Aba de Visão Geral */}
        <TabsContent value="overview" className="space-y-4">
          <ViralityScoreCard analysis={selectedClip} />

          {/* Cards de Métricas Rápidas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  Melhor Plataforma
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">TikTok</div>
                <p className="text-xs text-muted-foreground mt-1">
                  82% de compatibilidade com padrões de sucesso
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-500" />
                  Potencial de Views
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">250K</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Estimativa baseada no score
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Taxa de Engajamento</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">78%</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Engajamento esperado
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Aba de Fatores */}
        <TabsContent value="factors" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Breakdown de Fatores</CardTitle>
              <CardDescription>
                Análise detalhada de cada fator que influencia o potencial viral
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {selectedClip.factors.map((factor) => (
                  <div key={factor.name} className="space-y-2 p-4 border rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-sm">{factor.name}</h4>
                        <p className="text-xs text-muted-foreground mt-1">
                          {factor.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold">{factor.score}</div>
                        <Badge variant="outline" className="mt-1">
                          {factor.status.toUpperCase()}
                        </Badge>
                      </div>
                    </div>

                    {/* Barra de progresso */}
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          factor.status === "excellent"
                            ? "bg-green-500"
                            : factor.status === "good"
                              ? "bg-blue-500"
                              : factor.status === "fair"
                                ? "bg-yellow-500"
                                : "bg-red-500"
                        }`}
                        style={{ width: `${factor.score}%` }}
                      />
                    </div>

                    {/* Contribuição */}
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Peso: {Math.round(factor.weight * 100)}%</span>
                      <span>Contribuição: {factor.contribution.toFixed(2)} pts</span>
                    </div>

                    {/* Recomendação */}
                    {factor.recommendation && (
                      <div className="mt-2 p-2 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-700 dark:text-amber-400">
                        💡 {factor.recommendation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba de Radar */}
        <TabsContent value="radar">
          <ViralityRadarChart analysis={selectedClip} />
        </TabsContent>

        {/* Aba de Comparação */}
        <TabsContent value="comparison" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Comparação com Padrões de Sucesso</CardTitle>
              <CardDescription>
                Como seu clipe se compara com padrões bem-sucedidos em cada plataforma
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {selectedClip.platformComparison.map((platform) => (
                  <div key={platform.platform} className="space-y-3 p-4 border rounded-lg">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold">{platform.platform}</h4>
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-secondary rounded-full h-2">
                          <div
                            className="bg-green-500 h-2 rounded-full transition-all"
                            style={{ width: `${platform.percentageMatch}%` }}
                          />
                        </div>
                        <span className="font-bold text-sm w-12 text-right">
                          {platform.percentageMatch}%
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-semibold text-green-600 dark:text-green-400 mb-2">
                          ✓ Pontos Fortes
                        </p>
                        <ul className="space-y-1">
                          {platform.strengths.map((strength) => (
                            <li key={strength} className="text-xs text-muted-foreground">
                              • {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-2">
                          ✗ Pontos Fracos
                        </p>
                        <ul className="space-y-1">
                          {platform.weaknesses.map((weakness) => (
                            <li key={weakness} className="text-xs text-muted-foreground">
                              • {weakness}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Recomendações Finais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            Recomendações Prioritárias
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {selectedClip.topRecommendations.map((rec, idx) => (
              <div key={idx} className="flex gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold">
                  {idx + 1}
                </div>
                <div className="flex-1">
                  <p className="text-sm text-foreground">{rec}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
