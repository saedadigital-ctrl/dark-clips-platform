import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DetailedViralityAnalysis } from "../../../server/services/detailedViralityAnalysis";

interface ViralityRadarChartProps {
  analysis: DetailedViralityAnalysis;
  showComparison?: boolean;
  comparisonAnalysis?: DetailedViralityAnalysis;
}

/**
 * Componente de gráfico de radar SVG para visualizar fatores de viralidade
 * Mostra todos os 10 fatores em um padrão radial
 */
export default function ViralityRadarChart({
  analysis,
  showComparison = false,
  comparisonAnalysis,
}: ViralityRadarChartProps) {
  const factors = analysis.factors;
  const numFactors = factors.length;
  const radius = 150;
  const center = 200;

  // Calcular pontos para o polígono
  const points = factors.map((factor, idx) => {
    const angle = (idx / numFactors) * Math.PI * 2 - Math.PI / 2;
    const x = center + (factor.score / 100) * radius * Math.cos(angle);
    const y = center + (factor.score / 100) * radius * Math.sin(angle);
    return `${x},${y}`;
  });

  // Pontos de comparação (se fornecido)
  const comparisonPoints = comparisonAnalysis
    ? comparisonAnalysis.factors.map((factor, idx) => {
        const angle = (idx / numFactors) * Math.PI * 2 - Math.PI / 2;
        const x = center + (factor.score / 100) * radius * Math.cos(angle);
        const y = center + (factor.score / 100) * radius * Math.sin(angle);
        return `${x},${y}`;
      })
    : [];

  // Calcular labels
  const labels = factors.map((factor, idx) => {
    const angle = (idx / numFactors) * Math.PI * 2 - Math.PI / 2;
    const labelRadius = radius + 40;
    const x = center + labelRadius * Math.cos(angle);
    const y = center + labelRadius * Math.sin(angle);
    return { x, y, name: factor.name };
  });

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Análise de Fatores de Viralidade</CardTitle>
        <CardDescription>
          Visualização radial de todos os 10 fatores que influenciam o potencial viral
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Gráfico de Radar */}
          <div className="flex-1 flex justify-center">
            <svg width="500" height="500" viewBox="0 0 400 400" className="w-full max-w-md">
              {/* Grid de fundo */}
              {[20, 40, 60, 80, 100].map((percentage) => {
                const r = (percentage / 100) * radius;
                const points = Array.from({ length: numFactors }, (_, idx) => {
                  const angle = (idx / numFactors) * Math.PI * 2 - Math.PI / 2;
                  const x = center + r * Math.cos(angle);
                  const y = center + r * Math.sin(angle);
                  return `${x},${y}`;
                }).join(" ");

                return (
                  <g key={`grid-${percentage}`}>
                    <polygon
                      points={points}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="0.5"
                      className="text-muted-foreground/30"
                    />
                    <text
                      x={center}
                      y={center - r + 5}
                      textAnchor="middle"
                      fontSize="10"
                      className="text-muted-foreground fill-current"
                    >
                      {percentage}
                    </text>
                  </g>
                );
              })}

              {/* Linhas radiais */}
              {factors.map((_, idx) => {
                const angle = (idx / numFactors) * Math.PI * 2 - Math.PI / 2;
                const x = center + radius * Math.cos(angle);
                const y = center + radius * Math.sin(angle);
                return (
                  <line
                    key={`radial-${idx}`}
                    x1={center}
                    y1={center}
                    x2={x}
                    y2={y}
                    stroke="currentColor"
                    strokeWidth="0.5"
                    className="text-muted-foreground/20"
                  />
                );
              })}

              {/* Polígono de comparação (se fornecido) */}
              {showComparison && comparisonPoints.length > 0 && (
                <polygon
                  points={comparisonPoints.join(" ")}
                  fill="rgba(59, 130, 246, 0.1)"
                  stroke="rgb(59, 130, 246)"
                  strokeWidth="2"
                />
              )}

              {/* Polígono principal */}
              <polygon
                points={points.join(" ")}
                fill="rgba(34, 197, 94, 0.1)"
                stroke="rgb(34, 197, 94)"
                strokeWidth="2"
              />

              {/* Pontos de dados */}
              {factors.map((factor, idx) => {
                const angle = (idx / numFactors) * Math.PI * 2 - Math.PI / 2;
                const x = center + (factor.score / 100) * radius * Math.cos(angle);
                const y = center + (factor.score / 100) * radius * Math.sin(angle);
                return (
                  <circle
                    key={`point-${idx}`}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="rgb(34, 197, 94)"
                    stroke="white"
                    strokeWidth="2"
                  />
                );
              })}

              {/* Pontos de comparação */}
              {showComparison &&
                comparisonAnalysis?.factors.map((factor, idx) => {
                  const angle = (idx / numFactors) * Math.PI * 2 - Math.PI / 2;
                  const x = center + (factor.score / 100) * radius * Math.cos(angle);
                  const y = center + (factor.score / 100) * radius * Math.sin(angle);
                  return (
                    <circle
                      key={`comparison-point-${idx}`}
                      cx={x}
                      cy={y}
                      r="4"
                      fill="rgb(59, 130, 246)"
                      stroke="white"
                      strokeWidth="2"
                    />
                  );
                })}

              {/* Labels */}
              {labels.map((label, idx) => (
                <text
                  key={`label-${idx}`}
                  x={label.x}
                  y={label.y}
                  textAnchor="middle"
                  fontSize="11"
                  className="text-foreground fill-current font-semibold"
                >
                  {label.name.split(" ")[0]}
                </text>
              ))}
            </svg>
          </div>

          {/* Legenda e Estatísticas */}
          <div className="flex-1 space-y-4">
            <div className="space-y-3">
              <h3 className="font-semibold text-sm">Legenda</h3>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <span className="text-sm text-muted-foreground">Clipe Atual</span>
              </div>
              {showComparison && (
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span className="text-sm text-muted-foreground">Clipe de Comparação</span>
                </div>
              )}
            </div>

            {/* Estatísticas */}
            <div className="space-y-3 pt-4 border-t">
              <h3 className="font-semibold text-sm">Estatísticas</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Score Médio</span>
                  <span className="font-semibold">
                    {Math.round(
                      factors.reduce((sum, f) => sum + f.score, 0) / factors.length
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Score Máximo</span>
                  <span className="font-semibold">
                    {Math.max(...factors.map((f) => f.score))}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Score Mínimo</span>
                  <span className="font-semibold">
                    {Math.min(...factors.map((f) => f.score))}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Desvio Padrão</span>
                  <span className="font-semibold">
                    {calculateStdDev(factors.map((f) => f.score)).toFixed(1)}
                  </span>
                </div>
              </div>
            </div>

            {/* Fatores Balanceados */}
            <div className="space-y-3 pt-4 border-t">
              <h3 className="font-semibold text-sm">Análise de Balanceamento</h3>
              <div className="text-sm text-muted-foreground space-y-1">
                {calculateBalance(factors).map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{item.label}</span>
                    <span className="font-semibold">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Calcular desvio padrão
 */
function calculateStdDev(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squareDiffs = values.map((value) => Math.pow(value - mean, 2));
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(avgSquareDiff);
}

/**
 * Calcular análise de balanceamento
 */
function calculateBalance(
  factors: Array<{ score: number }>
): Array<{ label: string; value: string }> {
  const scores = factors.map((f) => f.score);
  const max = Math.max(...scores);
  const min = Math.min(...scores);
  const range = max - min;
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;

  const excellentCount = scores.filter((s) => s >= 85).length;
  const goodCount = scores.filter((s) => s >= 70 && s < 85).length;
  const fairCount = scores.filter((s) => s >= 55 && s < 70).length;
  const poorCount = scores.filter((s) => s < 55).length;

  return [
    { label: "Excelente (85+)", value: `${excellentCount}/10` },
    { label: "Bom (70-84)", value: `${goodCount}/10` },
    { label: "Aceitável (55-69)", value: `${fairCount}/10` },
    { label: "Fraco (<55)", value: `${poorCount}/10` },
    { label: "Variação", value: range > 40 ? "Alta" : range > 20 ? "Média" : "Baixa" },
  ];
}
