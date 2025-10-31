import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, AlertCircle, CheckCircle2, Target } from "lucide-react";
import type { DetailedViralityAnalysis } from "../../../server/services/detailedViralityAnalysis";

interface ViralityScoreCardProps {
  analysis: DetailedViralityAnalysis;
}

export default function ViralityScoreCard({ analysis }: ViralityScoreCardProps) {
  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-green-500";
    if (score >= 70) return "text-blue-500";
    if (score >= 55) return "text-yellow-500";
    return "text-red-500";
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 85) return "bg-green-500/10";
    if (score >= 70) return "bg-blue-500/10";
    if (score >= 55) return "bg-yellow-500/10";
    return "bg-red-500/10";
  };

  const getTierBadgeVariant = (tier: string) => {
    switch (tier) {
      case "viral":
        return "default";
      case "trending":
        return "secondary";
      case "good":
        return "outline";
      default:
        return "outline";
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Análise de Viralidade
            </CardTitle>
            <CardDescription>
              Breakdown detalhado dos fatores que influenciam o potencial viral
            </CardDescription>
          </div>
          <Badge variant={getTierBadgeVariant(analysis.viralityTier)}>
            {analysis.viralityTier.toUpperCase()}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Score Principal */}
        <div className={`p-4 rounded-lg ${getScoreBgColor(analysis.overallScore)}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium">Score Geral</span>
            <span className={`text-3xl font-bold ${getScoreColor(analysis.overallScore)}`}>
              {analysis.overallScore}
            </span>
          </div>
          <Progress value={analysis.overallScore} className="h-2" />
          <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
            <span>Confiança: {Math.round(analysis.confidence * 100)}%</span>
            <span>~{(analysis.estimatedViews / 1000).toFixed(0)}K views estimadas</span>
          </div>
        </div>

        {/* Tabs para diferentes visualizações */}
        <Tabs defaultValue="factors" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="factors">Fatores</TabsTrigger>
            <TabsTrigger value="platforms">Plataformas</TabsTrigger>
            <TabsTrigger value="recommendations">Recomendações</TabsTrigger>
          </TabsList>

          {/* Aba de Fatores */}
          <TabsContent value="factors" className="space-y-4">
            <div className="space-y-3">
              {analysis.factors.map((factor) => (
                <div key={factor.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{factor.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({Math.round(factor.weight * 100)}%)
                      </span>
                    </div>
                    <span className={`text-sm font-bold ${getScoreColor(factor.score)}`}>
                      {factor.score}
                    </span>
                  </div>
                  <Progress value={factor.score} className="h-2" />
                  <div className="flex items-center gap-2">
                    {factor.status === "excellent" && (
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    )}
                    {factor.status === "good" && (
                      <CheckCircle2 className="w-4 h-4 text-blue-500" />
                    )}
                    {factor.status === "fair" && (
                      <AlertCircle className="w-4 h-4 text-yellow-500" />
                    )}
                    {factor.status === "poor" && (
                      <AlertCircle className="w-4 h-4 text-red-500" />
                    )}
                    <span className="text-xs text-muted-foreground">{factor.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Aba de Plataformas */}
          <TabsContent value="platforms" className="space-y-4">
            {analysis.platformComparison.map((platform) => (
              <div key={platform.platform} className="space-y-2 p-3 border rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{platform.platform}</span>
                  <span className={`text-lg font-bold ${getScoreColor(platform.percentageMatch)}`}>
                    {platform.percentageMatch}%
                  </span>
                </div>
                <Progress value={platform.percentageMatch} className="h-2" />

                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <p className="text-xs font-semibold text-green-500 mb-1">Pontos Fortes</p>
                    <div className="space-y-1">
                      {platform.strengths.slice(0, 2).map((strength) => (
                        <div key={strength} className="text-xs text-muted-foreground">
                          ✓ {strength}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-red-500 mb-1">Pontos Fracos</p>
                    <div className="space-y-1">
                      {platform.weaknesses.slice(0, 2).map((weakness) => (
                        <div key={weakness} className="text-xs text-muted-foreground">
                          ✗ {weakness}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </TabsContent>

          {/* Aba de Recomendações */}
          <TabsContent value="recommendations" className="space-y-3">
            {analysis.topRecommendations.length > 0 ? (
              <>
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                  <p className="text-sm font-semibold text-blue-500 mb-2 flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    Top Recomendações
                  </p>
                  <ul className="space-y-2">
                    {analysis.topRecommendations.map((rec, idx) => (
                      <li key={idx} className="text-sm text-muted-foreground flex gap-2">
                        <span className="text-blue-500 font-bold">{idx + 1}.</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <p className="text-sm font-semibold text-amber-500 mb-2">Próximos Passos</p>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Implemente as recomendações em ordem de prioridade</li>
                    <li>• Re-analise o clipe após as mudanças</li>
                    <li>• Compare com clipes bem-sucedidos em sua niche</li>
                  </ul>
                </div>
              </>
            ) : (
              <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                <p className="text-sm font-semibold text-green-500 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Excelente trabalho!
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Seu clipe está otimizado em todos os fatores principais.
                </p>
              </div>
            )}

            {/* Métricas Estimadas */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="p-3 border rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Views Estimadas</p>
                <p className="text-lg font-bold">
                  {(analysis.estimatedViews / 1000).toFixed(0)}K
                </p>
              </div>
              <div className="p-3 border rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Taxa de Engajamento</p>
                <p className="text-lg font-bold">
                  {(analysis.estimatedEngagementRate * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
