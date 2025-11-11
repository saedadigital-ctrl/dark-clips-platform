import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { Link, Loader2, Download, Share2, Edit, Play } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { toast } from "sonner";

export default function Clips() {
  const [videoLink, setVideoLink] = useState("");
  const [linkProcessing, setLinkProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [generatedClips, setGeneratedClips] = useState<any[]>([]);
  const processVideoMutation = trpc.linkProcessing.processVideoFromLink.useMutation();
  const utils = trpc.useUtils();
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Limpar polling quando componente desmontar
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  // Polling de status do job
  const startPolling = async (jobId: string) => {
    setCurrentJobId(jobId);
    
    const checkStatus = async () => {
      try {
        // Usar utils do tRPC para polling
        const status = await utils.client.linkProcessing.getJobStatus.query({ jobId });
        
        if (!status.found) {
          console.error('Job não encontrado:', jobId);
          stopPolling();
          toast.error("Job não encontrado");
          setLinkProcessing(false);
          return;
        }
        
        setProcessingProgress(status.progress || 0);
        
        if (status.status === 'completed' && status.result) {
          stopPolling();
          setLinkProcessing(false);
          
          // Worker retorna { success, data, jobId, completedAt }
          const resultData = status.result.data || status.result;
          const clips = resultData.clipsGenerated || [];
          
          toast.success(`Processamento concluído!`, {
            description: `${clips.length} clipes gerados`,
          });
          
          setGeneratedClips(clips);
          setVideoLink("");
          setCurrentJobId(null);
          setProcessingProgress(0);
        } else if (status.status === 'failed') {
          stopPolling();
          setLinkProcessing(false);
          
          toast.error("Erro no processamento", {
            description: status.error || "Tente novamente",
          });
          
          setCurrentJobId(null);
          setProcessingProgress(0);
        }
      } catch (error) {
        console.error('Erro ao verificar status:', error);
      }
    };
    
    // Verificar imediatamente
    await checkStatus();
    
    // Polling a cada 3 segundos
    pollingIntervalRef.current = setInterval(checkStatus, 3000);
  };
  
  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  const handleProcessLink = async () => {
    if (!videoLink.trim()) {
      toast.error("Cole um link válido");
      return;
    }
    
    setLinkProcessing(true);
    setProcessingProgress(0);
    
    try {
      const result = await processVideoMutation.mutateAsync({
        url: videoLink,
        numberOfClips: 5,
        clipsFormat: "vertical",
      });
      
      // Se retornou jobId, iniciar polling
      if ('jobId' in result && result.jobId) {
        toast.info("Vídeo adicionado à fila", {
          description: "Processamento iniciado em background",
        });
        
        await startPolling(result.jobId);
      } else if ('clipsGenerated' in result) {
        // Processamento síncrono (fallback)
        toast.success(`Processamento concluído!`, {
          description: `${result.clipsGenerated.length} clipes gerados`,
        });
        
        setGeneratedClips(result.clipsGenerated);
        setVideoLink("");
        setLinkProcessing(false);
      }
    } catch (error) {
      console.error("Erro ao processar link:", error);
      toast.error("Erro ao processar vídeo", {
        description: error instanceof Error ? error.message : "Tente novamente",
      });
      setLinkProcessing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-500";
    if (score >= 70) return "text-blue-500";
    if (score >= 50) return "text-yellow-500";
    return "text-red-500";
  };

  const getScoreBadgeVariant = (score: number): "default" | "secondary" | "destructive" | "outline" => {
    if (score >= 90) return "default";
    if (score >= 70) return "secondary";
    if (score >= 50) return "outline";
    return "destructive";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Gerenciador de Vídeos</h1>
          <p className="text-muted-foreground mt-1">
            Cole um link de vídeo para gerar clipes virais automaticamente
          </p>
        </div>

        {/* Input de Link */}
        <Card>
          <CardHeader>
            <CardTitle>Processar Vídeo</CardTitle>
            <CardDescription>
              Cole o link de um vídeo do YouTube, Vimeo, TikTok ou Instagram
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                placeholder="https://www.youtube.com/watch?v=..."
                value={videoLink}
                onChange={(e) => setVideoLink(e.target.value)}
                disabled={linkProcessing}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleProcessLink();
                  }
                }}
              />
              <Button
                onClick={handleProcessLink}
                disabled={!videoLink.trim() || linkProcessing}
                className="whitespace-nowrap"
              >
                {linkProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processando... {processingProgress}%
                  </>
                ) : (
                  <>
                    <Link className="w-4 h-4 mr-2" />
                    Gerar Clipes
                  </>
                )}
              </Button>
            </div>
            {linkProcessing && processingProgress > 0 && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Progresso</span>
                  <span className="font-medium">{processingProgress}%</span>
                </div>
                <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-500 ease-out"
                    style={{ width: `${processingProgress}%` }}
                  />
                </div>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              O sistema irá baixar, transcrever e gerar 5 clipes em formato vertical (9:16)
            </p>
          </CardContent>
        </Card>

        {/* Grid de Clipes */}
        {generatedClips.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">
                Clipes Gerados ({generatedClips.length})
              </h2>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Baixar Todos
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {generatedClips.map((clip, index) => (
                <Card key={clip.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative aspect-[9/16] bg-muted">
                    <img
                      src={clip.previewUrl}
                      alt={clip.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2">
                      <Badge variant={getScoreBadgeVariant(clip.viralScore)}>
                        {clip.viralScore}/100
                      </Badge>
                    </div>
                    <div className="absolute bottom-2 left-2 right-2">
                      <div className="bg-black/70 backdrop-blur-sm rounded px-2 py-1 text-xs text-white">
                        {clip.duration}s • {clip.format}
                      </div>
                    </div>
                  </div>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base line-clamp-1">
                      {clip.title}
                    </CardTitle>
                    <CardDescription className="text-xs line-clamp-2">
                      {clip.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Padrões Detectados */}
                    <div>
                      <p className="text-xs font-medium mb-1">Padrões Virais:</p>
                      <div className="flex flex-wrap gap-1">
                        {clip.patterns.map((pattern: string) => (
                          <Badge key={pattern} variant="outline" className="text-xs">
                            {pattern}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Recomendações */}
                    {clip.recommendations && clip.recommendations.length > 0 && (
                      <div>
                        <p className="text-xs font-medium mb-1">Recomendações:</p>
                        <ul className="text-xs text-muted-foreground space-y-1">
                          {clip.recommendations.slice(0, 2).map((rec: string, i: number) => (
                            <li key={i} className="line-clamp-1">• {rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Ações */}
                    <div className="flex gap-2 pt-2">
                      <Button 
                        size="sm" 
                        variant="default" 
                        className="flex-1"
                        onClick={() => {
                          if (clip.url) {
                            window.open(clip.url, '_blank');
                          } else {
                            toast.error('URL do clipe não disponível');
                          }
                        }}
                      >
                        <Play className="w-3 h-3 mr-1" />
                        Preview
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          if (clip.url) {
                            const a = document.createElement('a');
                            a.href = clip.url;
                            a.download = `${clip.title || 'clip'}.mp4`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            toast.success('Download iniciado!');
                          } else {
                            toast.error('URL do clipe não disponível');
                          }
                        }}
                      >
                        <Download className="w-3 h-3" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          if (clip.url) {
                            navigator.clipboard.writeText(clip.url);
                            toast.success('Link copiado!');
                          } else {
                            toast.error('URL do clipe não disponível');
                          }
                        }}
                      >
                        <Share2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Estado Vazio */}
        {generatedClips.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <Link className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Nenhum clipe gerado ainda</h3>
              <p className="text-sm text-muted-foreground text-center max-w-md">
                Cole um link de vídeo acima para começar a gerar clipes virais automaticamente
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
