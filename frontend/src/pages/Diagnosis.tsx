import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Brain, Upload, Loader2, ScanLine, Info, CheckCircle2, Camera, X, Pill, ShieldAlert } from "lucide-react";
import api from '../services/api';

export default function Diagnosis() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [bodyPart, setBodyPart] = useState('skin');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();

  const [cameraError, setCameraError] = useState<string | null>(null);

  const startCamera = async () => {
    console.log("Starting camera...");
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported in this browser");
      }
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user', 
          width: { min: 640, ideal: 1280 }, 
          height: { min: 480, ideal: 720 } 
        } 
      });
      console.log("Camera stream obtained:", s);
      setStream(s);
      setIsCameraActive(true);
      setPreviewUrl(null);
      setFile(null);
      toast({
        title: "Camera Started",
        description: "Position yourself and click the green button.",
      });
    } catch (err: any) {
      console.error("Camera error:", err);
      const msg = err.message || "Could not access camera. Please check permissions.";
      setCameraError(msg);
      toast({
        variant: "destructive",
        title: "Camera Error",
        description: msg,
      });
      setIsCameraActive(false);
      setStream(null);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (isCameraActive && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [isCameraActive, stream]);

  const captureImage = () => {
    console.log("Capturing image...");
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Ensure dimensions are valid
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        console.warn("Video metadata not loaded yet");
        toast({
          variant: "destructive",
          title: "Capture Error",
          description: "Video is not ready. Please wait a moment.",
        });
        return;
      }
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            console.log("Blob created successfully");
            const capturedFile = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
            setFile(capturedFile);
            setPreviewUrl(URL.createObjectURL(blob));
            stopCamera();
            // Automatically trigger prediction after capture
            setTimeout(() => {
              console.log("Automatically triggering prediction...");
              const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
              toast({
                title: "Scan Captured",
                description: "AI is now analyzing the image...",
              });
              handlePredict(fakeEvent, capturedFile);
            }, 100);
          } else {
            console.error("Failed to create blob from canvas");
          }
        }, 'image/jpeg', 0.9);
      } else {
        console.error("Failed to get 2D context from canvas");
      }
    } else {
      console.warn("videoRef or canvasRef is null during capture");
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handlePredict = async (e: React.FormEvent, overrideFile?: File) => {
    if (e) e.preventDefault();
    const fileToUse = overrideFile || file;
    if (!fileToUse) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('file', fileToUse);
    formData.append('body_part', bodyPart);

    try {
      const response = await api.post('/api/predictions/predict', formData, {
        params: { body_part: bodyPart },
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(response.data);
      toast({
        title: "Analysis Complete",
        description: "AI diagnosis result is ready.",
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Prediction Failed",
        description: "Error processing the image. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-6 space-y-6 overflow-y-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">AI Diagnosis</h1>
        <p className="text-sm text-muted-foreground">Upload medical scans or images for AI-powered health analysis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/40 shadow-xl overflow-hidden">
          <CardHeader className="bg-muted/20 border-b border-border/40">
            <CardTitle className="flex items-center gap-2">
              <Upload className="text-primary" size={20} />
              Upload Scan
            </CardTitle>
            <CardDescription>Select the body part and upload your image</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handlePredict} className="space-y-6">
              <div className="space-y-3">
                <Label>Select Body Part / Scan Type</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {['skin', 'eye', 'oral', 'bone', 'lungs', 'muac'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setBodyPart(p)}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl border-2 transition-all ${
                        bodyPart === p 
                        ? 'border-primary bg-primary/10 text-primary shadow-sm' 
                        : 'border-border/50 hover:border-border hover:bg-muted text-muted-foreground'
                      }`}
                    >
                      {p.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Image File</Label>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    className="h-8 gap-2"
                    onClick={() => isCameraActive ? stopCamera() : startCamera()}
                  >
                    {isCameraActive ? <X size={14} /> : <Camera size={14} />}
                    {isCameraActive ? 'Cancel Camera' : 'Use Camera'}
                  </Button>
                </div>
                
                {isCameraActive ? (
                  <div className="space-y-4">
                    <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border-2 border-primary shadow-lg shadow-primary/20">
                      <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        className="w-full h-full object-cover"
                      />
                      
                      {/* Scanning Animation Overlay */}
                      <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-primary/60 shadow-[0_0_15px_rgba(var(--primary),0.8)] animate-[scan_2s_linear_infinite] z-10" />
                        <div className="absolute inset-0 border-[40px] border-black/20" />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-2 border-dashed border-primary/40 rounded-full animate-pulse" />
                        <div className="absolute top-4 left-4 bg-primary/80 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 shadow-lg">
                          <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          LIVE SCANNING
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-3 p-4 bg-muted/20 rounded-2xl border border-border/40">
                      <Button 
                        type="button" 
                        onClick={captureImage}
                        className="rounded-full h-24 w-24 bg-emerald-500 hover:bg-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.8)] border-8 border-white group relative transition-all active:scale-95 animate-pulse"
                        size="icon"
                        disabled={loading}
                      >
                        {loading ? (
                          <Loader2 className="w-10 h-10 animate-spin text-white" />
                        ) : (
                          <div className="w-14 h-14 rounded-full border-4 border-white/80 group-hover:scale-110 transition-transform duration-200 flex items-center justify-center">
                            <div className="w-10 h-10 rounded-full bg-white shadow-inner" />
                          </div>
                        )}
                      </Button>
                      <div className="text-center">
                        <p className="text-emerald-600 font-black text-sm uppercase tracking-[0.3em]">
                          Capture Scan
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          Align the target area and click the shutter button
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cameraError && (
                      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-2xl text-center">
                        <p className="text-xs text-destructive font-bold mb-2">Camera Error: {cameraError}</p>
                        <Button variant="outline" size="sm" type="button" onClick={startCamera}>Retry Camera</Button>
                      </div>
                    )}
                    <div 
                      className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
                        file ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-primary/50'
                      }`}
                      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (e.dataTransfer.files?.[0]) setFile(e.dataTransfer.files[0]);
                      }}
                    >
                      <input
                        type="file"
                        id="file-upload"
                        className="hidden"
                        onChange={(e) => {
                          const selectedFile = e.target.files?.[0] || null;
                          setFile(selectedFile);
                          if (selectedFile) {
                            setPreviewUrl(URL.createObjectURL(selectedFile));
                          }
                        }}
                        accept="image/*"
                      />
                      {previewUrl ? (
                        <div className="relative w-full max-w-sm mx-auto aspect-square rounded-xl overflow-hidden shadow-md group">
                          <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                          {loading && (
                            <div className="absolute inset-0 bg-primary/20 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3">
                              <div className="w-full h-1 bg-primary/60 shadow-[0_0_15px_rgba(var(--primary),0.8)] animate-[scan_1.5s_linear_infinite] absolute top-0" />
                              <Loader2 className="w-10 h-10 text-white animate-spin drop-shadow-lg" />
                              <p className="text-white font-bold text-sm tracking-widest uppercase animate-pulse">Analyzing...</p>
                            </div>
                          )}
                          {!loading && (
                            <button 
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setFile(null);
                                setPreviewUrl(null);
                              }}
                              className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-full hover:bg-black/80 transition-colors shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      ) : (
                        <label htmlFor="file-upload" className="cursor-pointer space-y-3 block">
                          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto">
                            <ScanLine className={file ? 'text-primary' : 'text-muted-foreground'} size={24} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{file ? file.name : 'Click or drag image to upload'}</p>
                            <p className="text-xs text-muted-foreground mt-1">Supports PNG, JPG up to 10MB</p>
                          </div>
                        </label>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <canvas ref={canvasRef} className="hidden" />

              <Button type="submit" disabled={loading || !file || isCameraActive} className="w-full gradient-primary hover:opacity-90 transition-all rounded-xl py-6 shadow-lg shadow-primary/20">
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Run AI Diagnosis"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {result ? (
          <Card className="border-border/40 shadow-xl overflow-hidden animate-in fade-in slide-in-from-right-4 duration-500">
            <CardHeader className="bg-muted/20 border-b border-border/40">
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="text-primary" size={20} />
                Diagnosis Result
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-muted/30 border border-border/40">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Predicted Condition</p>
                  <p className="text-xl font-heading font-bold mt-1 text-foreground">{result.predicted_name}</p>
                </div>
                <div className={`px-4 py-2 rounded-xl font-bold text-sm ${
                  result.priority === 'critical' ? 'bg-destructive/10 text-destructive border border-destructive/20' :
                  result.priority === 'high' ? 'bg-orange-500/10 text-orange-500 border border-orange-500/20' :
                  'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                }`}>
                  {result.priority.toUpperCase()}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <span>Confidence Level</span>
                  <span>{(result.confidence * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full gradient-primary transition-all duration-1000" 
                    style={{ width: `${result.confidence * 100}%` }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10">
                <div className="flex items-start gap-3">
                  <Info className="text-primary mt-1" size={18} />
                  <div>
                    <p className="text-sm font-semibold text-primary">AI Recommendation</p>
                    <p className="text-sm text-foreground/80 mt-1 leading-relaxed whitespace-pre-wrap">
                      {result.ai_advice || "The AI model has detected potential indicators of this condition. Please consult a qualified medical professional for a formal diagnosis and treatment plan."}
                    </p>
                  </div>
                </div>
              </div>

              {bodyPart === 'eye' && result.predicted_class !== 'normal' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                    <div className="flex items-start gap-3">
                      <Pill className="text-amber-600 mt-1" size={18} />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-amber-800">Medications</p>
                        <p className="text-xs text-amber-700 mt-1 leading-relaxed whitespace-pre-wrap">
                          {result.medications || "Consult an ophthalmologist for prescribed medications"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200">
                    <div className="flex items-start gap-3">
                      <ShieldAlert className="text-blue-600 mt-1" size={18} />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-blue-800">Precautions</p>
                        <p className="text-xs text-blue-700 mt-1 leading-relaxed whitespace-pre-wrap">
                          {result.precautions || "Seek professional medical advice promptly"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-border/40 rounded-3xl bg-muted/10 opacity-60">
            <Brain size={48} className="text-muted-foreground mb-4" />
            <p className="text-sm font-medium text-muted-foreground">Analysis results will appear here</p>
          </div>
        )}
      </div>
    </div>
  );
}
