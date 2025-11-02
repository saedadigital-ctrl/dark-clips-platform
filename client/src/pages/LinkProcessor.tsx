import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Play, AlertCircle, CheckCircle2 } from "lucide-react";
import { trpc } from "@/lib/trpc";

interface GeneratedClip {
  id: string;
  startTime: number;
  duration: number;
  title: string;
  description: string;
  viralScore: number;
  previewUrl: string;
  format: string;
  patterns: string[];
  recommendations: string[];
}

export default function LinkProcessor() {
  const [videoUrl, setVideoUrl] = useState("");
  const [numberOfClips, setNumberOfClips] = useState(5);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedClips, setGeneratedClips] = useState<GeneratedClip[]>([]);
  const [selectedClips, setSelectedClips] = useState<Set<string>>(new Set());
  const [videoInfo, setVideoInfo] = useState<any>(null);
  const [error, setError] = useState("");
  const [isValidated, setIsValidated] = useState(false);

  const validateLink = trpc.linkProcessing.validateLink.useQuery(
    { url: videoUrl },
    { enabled: false }
  );
  // Usar endpoint público para testes
  const processVideoMutation = trpc.linkProcessing.processVideoFromLinkPublic.useMutation();

  const handleValidateLink = async () => {
    setError("");
    if (!videoUrl.trim()) {
      setError("Por favor, insira uma URL valida");
      return;
    }
    try {
      const result = await validateLink.refetch();
      if (!result.data) {
        setError("Erro ao validar link. Tente novamente.");
        return;
      }
      if (result.data?.valid) {
        setVideoInfo(result.data);
      } else {
        setError("Link invalido ou nao suportado. Tente outro link.");
      }
    } catch (err: any) {
      console.error("Erro ao validar link:", err);
      setError("Erro ao validar link. Verifique a URL e tente novamente.");
    }
  };

  const handleProcessVideo = async () => {
    setError("");
    setIsProcessing(true);
    try {
      if (!videoInfo) {
        setError("Valide o link primeiro antes de gerar clipes");
        setIsProcessing(false);
        return;
      }
      
      const result = await processVideoMutation.mutateAsync({
        url: videoUrl,
        numberOfClips,
        clipsFormat: "vertical",
      });

      if (result && result.status === "completed" && result.clipsGenerated && result.clipsGenerated.length > 0) {
        setGeneratedClips(result.clipsGenerated);
        setSelectedClips(new Set(result.clipsGenerated.map((c: any) => c.id)));
      } else {
        setError("Erro ao processar video. Tente novamente.");
      }
    } catch (err: any) {
      console.error("Erro ao processar video:", err);
      setError("Erro ao processar video. Verifique o link e tente novamente.");
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleClipSelection = (clipId: string) => {
    const newSelected = new Set(selectedClips);
    if (newSelected.has(clipId)) {
      newSelected.delete(clipId);
    } else {
      newSelected.add(clipId);
    }
    setSelectedClips(newSelected);
  };

  const handlePublishSelected = async () => {
    // Em produção, publicar clipes selecionados
    console.log("Publicando clipes:", Array.from(selectedClips));
  };

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle>Gerar Clipes de um Link</CardTitle>
          <CardDescription>
            Cole um link do YouTube, Vimeo ou outro vídeo para gerar clipes automaticamente
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">URL do Vídeo</label>
            <Input
              placeholder="https://www.youtube.com/watch?v=..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              disabled={isProcessing}
            />
          </div>

          {videoInfo && (
            <div className="p-3 bg-green-50 rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="w-4 h-4" />
                <span className="font-medium">{videoInfo.title}</span>
              </div>
              <p className="text-sm text-green-600">
                Duração: {Math.floor(videoInfo.duration / 60)} minutos
              </p>
              <p className="text-sm text-green-600">
                Tempo estimado de processamento: {videoInfo.estimatedProcessingTime}s
              </p>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">Número de Clipes</label>
            <Input
              type="number"
              min="1"
              max="20"
              value={numberOfClips}
              onChange={(e) => setNumberOfClips(parseInt(e.target.value))}
              disabled={isProcessing}
            />
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleValidateLink}
              disabled={!videoUrl || isProcessing}
            >
              Validar Link
            </Button>
            <Button
              onClick={handleProcessVideo}
              disabled={!videoInfo || isProcessing}
            >
              {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isProcessing ? "Processando..." : "Gerar Clipes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Generated Clips Section */}
      {generatedClips.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Clipes Gerados ({generatedClips.length})</CardTitle>
            <CardDescription>
              Selecione os clipes que deseja publicar
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {generatedClips.map((clip) => (
                <div
                  key={clip.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-all ${
                    selectedClips.has(clip.id)
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => toggleClipSelection(clip.id)}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedClips.has(clip.id)}
                      onChange={() => toggleClipSelection(clip.id)}
                      className="mt-1"
                    />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium">{clip.title}</h3>
                        <span className="text-sm font-bold text-blue-600">
                          {clip.viralScore}/100
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{clip.description}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Play className="w-3 h-3" />
                        {clip.startTime}s - {clip.duration}s
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {clip.patterns.map((pattern) => (
                          <span
                            key={pattern}
                            className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                          >
                            {pattern}
                          </span>
                        ))}
                      </div>
                      {clip.recommendations.length > 0 && (
                        <div className="text-xs text-amber-600 mt-2">
                          💡 {clip.recommendations[0]}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-4 border-t">
              <Button
                onClick={handlePublishSelected}
                disabled={selectedClips.size === 0}
                className="flex-1"
              >
                Publicar {selectedClips.size} Clipe{selectedClips.size !== 1 ? "s" : ""}
              </Button>
              <Button variant="outline" onClick={() => setGeneratedClips([])}>
                Limpar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
