import { getSongById } from "@/services/songs";
import ChordProRenderer from "@hosanna/chordpro/renderer";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import SongSkeleton from "./loaders/SongSkeleton";
import { useCallback, useEffect, useRef, useState } from "react";
import useChordAudio from "@/hooks/useChordAudio";
import { toPng } from "html-to-image";
import {
  ArrowLeft,
  Heart,
  Loader,
  Minus,
  Pause,
  Play,
  Plus,
} from "lucide-react";
import { addFavorite, removeFavorite } from "@/services/favorites";
import { Button, FormControlLabel, Switch } from "@mui/material";

const MIN_SCROLL_SPEED = 1;
const MAX_SCROLL_SPEED = 10;

const Song = () => {
  const [minimized, setMinimized] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const chordContainerRef = useRef<HTMLDivElement | null>(null);

  const animationFrameRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const scrollSpeedRef = useRef(1);
  const scrollPositionRef = useRef(0);

  const songId = useParams().id;
  const queryClient = useQueryClient();

  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(3);

  const { data, isFetching } = useQuery({
    queryKey: ["song_by_id", songId],
    queryFn: () => getSongById(Number(songId)),
    refetchOnWindowFocus: false,
  });

  const { mutate: addToFavorites, isPending: isPendingAddToFavorites } =
    useMutation({
      mutationKey: ["add-to-favorites"],
      mutationFn: (songId: number) => {
        return addFavorite(Number(songId));
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["song_by_id"] });
      },
    });

  const {
    mutate: removeFromFavorites,
    isPending: isPendingRemoveFromFavorites,
  } = useMutation({
    mutationKey: ["remove-from-favorites"],
    mutationFn: (songId: number) => {
      return removeFavorite(Number(songId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["song_by_id"] });
    },
  });

  const { playChord, loading } = useChordAudio();

  // --------------------------------------------------
  // Chord click
  // --------------------------------------------------

  useEffect(() => {
    const container = chordContainerRef.current;

    if (!container || isFetching || loading) {
      return;
    }

    const handleChordClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      const chordElement = target.closest(
        "span.cursor-pointer",
      ) as HTMLElement | null;

      if (!chordElement || !container.contains(chordElement)) {
        return;
      }

      const chord = chordElement.textContent?.trim();

      if (!chord) {
        return;
      }

      playChord(chord);
    };

    container.addEventListener("click", handleChordClick);

    return () => {
      container.removeEventListener("click", handleChordClick);
    };
  }, [isFetching, loading, playChord]);

  // --------------------------------------------------
  // Stop auto scroll
  // --------------------------------------------------

  const stopAutoScroll = useCallback(() => {
    setIsAutoScrolling(false);

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    lastFrameTimeRef.current = null;
  }, []);

  // --------------------------------------------------
  // Start auto scroll
  // --------------------------------------------------

  const startAutoScroll = useCallback(() => {
    if (animationFrameRef.current !== null) {
      return;
    }

    setIsAutoScrolling(true);

    const currentScroll = window.scrollY;

    // Ξεκινάμε από την πραγματική θέση
    scrollPositionRef.current = currentScroll;
    lastFrameTimeRef.current = null;

    const getScrollSpeed = (speed: number) => {
      switch (speed) {
        case 1:
          return 3;
        case 2:
          return 15;
        case 3:
          return 30;
        case 4:
          return 50;
        case 5:
          return 80;
        case 6:
          return 100;
        case 7:
          return 120;
        case 8:
          return 150;
        case 9:
          return 230;
        case 10:
          return 350;
        default:
          return 20;
      }
    };

    const scroll = (timestamp: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = timestamp;
      }

      const deltaTime = timestamp - lastFrameTimeRef.current;

      lastFrameTimeRef.current = timestamp;

      const documentHeight = document.documentElement.scrollHeight;

      const viewportHeight = window.innerHeight;

      const maxScroll = documentHeight - viewportHeight;

      if (scrollPositionRef.current >= maxScroll) {
        window.scrollTo(0, maxScroll);
        stopAutoScroll();
        return;
      }

      const pixelsPerSecond = getScrollSpeed(scrollSpeedRef.current);

      const pixelsToScroll = (pixelsPerSecond * deltaTime) / 1000;

      // Κρατάμε δεκαδική θέση
      scrollPositionRef.current += pixelsToScroll;

      // Κάνουμε το πραγματικό scroll
      window.scrollTo(0, Math.min(scrollPositionRef.current, maxScroll));

      animationFrameRef.current = requestAnimationFrame(scroll);
    };

    animationFrameRef.current = requestAnimationFrame(scroll);
  }, [stopAutoScroll]);

  // --------------------------------------------------
  // Toggle
  // --------------------------------------------------

  const toggleAutoScroll = () => {
    if (isAutoScrolling) {
      stopAutoScroll();
    } else {
      startAutoScroll();
    }
  };

  // --------------------------------------------------
  // Speed
  // --------------------------------------------------

  const decreaseSpeed = () => {
    setScrollSpeed((currentSpeed) => {
      const newSpeed = Math.max(MIN_SCROLL_SPEED, currentSpeed - 1);

      scrollSpeedRef.current = newSpeed;

      return newSpeed;
    });
  };

  const increaseSpeed = () => {
    setScrollSpeed((currentSpeed) => {
      const newSpeed = Math.min(MAX_SCROLL_SPEED, currentSpeed + 1);

      scrollSpeedRef.current = newSpeed;

      return newSpeed;
    });
  };

  const handleAddToFavorites = (songId: number) => {
    addToFavorites(songId);
  };

  const handleRemoveFromFavorites = (songId: number) => {
    removeFromFavorites(songId);
  };

  const getSongTitle = (content: any, artist: string) => {
    const title = content.match(/\{title:\s*(.*?)\}/i)?.[1] ?? "";

    const formattedTitle = title.replace(/\s+/g, "_");
    const formattedArtist = artist.replace(/\s+/g, "_");

    return `${formattedTitle}-${formattedArtist}`;
  };

  const handleExportImage = async () => {
    const element = document.getElementById("song-content");

    if (!element) return;
    try {
      setIsGenerating(true);
      const dataUrl = await toPng(element, {
        backgroundColor: "#ffffff",
        pixelRatio: 2,
      });

      const link = document.createElement("a");
      link.download = getSongTitle(
        data?.song[0]?.content,
        data?.song[0]?.artistName,
      );
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Image generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  // --------------------------------------------------
  // Cleanup
  // --------------------------------------------------

  useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      animationFrameRef.current = null;
      lastFrameTimeRef.current = null;
    };
  }, []);

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="song-page">
      {isFetching ? (
        <SongSkeleton />
      ) : (
        <div
          ref={chordContainerRef}
          className="px-4 py-4 sm:px-6 bg-slate-50 dark:bg-slate-950 print-page select-text leading-relaxed no-scrollbar relative"
        >
          {/* ----------------------------------------
              Back
          ---------------------------------------- */}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "12px",
            }}
          >
            <button
              type="button"
              onClick={() => window.history.back()}
              aria-label="Πίσω"
              style={{
                width: "40px",
                height: "40px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "none",
                borderRadius: "8px",
                background: "#f1f5f9",
                color: "#111827",
                cursor: "pointer",
              }}
            >
              <ArrowLeft size={22} />
            </button>

            <span>Πίσω</span>
            <div>
              <FormControlLabel
                control={
                  <Switch
                    checked={minimized}
                    onChange={() => setMinimized(!minimized)}
                  />
                }
                label="Minimize"
              />
            </div>
            <div>
              <Button
                variant="contained"
                disabled={isGenerating}
                loading={isGenerating}
                onClick={handleExportImage}
              >
                Print
              </Button>
            </div>
          </div>

          {/* ----------------------------------------
              Auto scroll controls
          ---------------------------------------- */}

          <div
            style={{
              position: "fixed",
              bottom: "10px",
              right: "6px",
              zIndex: 1000,
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px",
              borderRadius: "12px",
              background: "rgba(255, 255, 255, 0.95)",
              boxShadow: "0 4px 16px rgba(0, 0, 0, 0.15)",
              backdropFilter: "blur(8px)",
              opacity: 0.6,
            }}
          >
            {/* Play / Pause */}

            <button
              type="button"
              onClick={toggleAutoScroll}
              aria-label={
                isAutoScrolling
                  ? "Σταμάτημα αυτόματου scroll"
                  : "Έναρξη αυτόματου scroll"
              }
              style={{
                width: "40px",
                height: "40px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "none",
                borderRadius: "8px",
                background: isAutoScrolling ? "#dc2626" : "#111827",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              {isAutoScrolling ? <Pause size={18} /> : <Play size={18} />}
            </button>

            {/* Decrease */}

            <button
              type="button"
              onClick={decreaseSpeed}
              disabled={scrollSpeed <= MIN_SCROLL_SPEED}
              aria-label="Μείωση ταχύτητας"
              style={{
                width: "32px",
                height: "32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "none",
                borderRadius: "7px",
                background: "#f1f5f9",
                cursor:
                  scrollSpeed <= MIN_SCROLL_SPEED ? "not-allowed" : "pointer",
                opacity: scrollSpeed <= MIN_SCROLL_SPEED ? 0.4 : 1,
              }}
            >
              <Minus size={16} />
            </button>

            {/* Speed */}

            <span
              style={{
                minWidth: "28px",
                textAlign: "center",
                fontSize: "13px",
                fontWeight: 700,
                color: "#111827",
              }}
            >
              {scrollSpeed}
            </span>

            {/* Increase */}

            <button
              type="button"
              onClick={increaseSpeed}
              disabled={scrollSpeed >= MAX_SCROLL_SPEED}
              aria-label="Αύξηση ταχύτητας"
              style={{
                width: "32px",
                height: "32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "none",
                borderRadius: "7px",
                background: "#f1f5f9",
                cursor:
                  scrollSpeed >= MAX_SCROLL_SPEED ? "not-allowed" : "pointer",
                opacity: scrollSpeed >= MAX_SCROLL_SPEED ? 0.4 : 1,
              }}
            >
              <Plus size={16} />
            </button>
          </div>

          {/* ----------------------------------------
              Song header
          ---------------------------------------- */}

          <h2
            style={{
              fontSize: "25px",
              fontWeight: 700,
              textAlign: "center",
            }}
          >
            <Link to={`/artists/${data?.song[0]?.artist_id}`}>
              {data?.song[0]?.artistName}
            </Link>
          </h2>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: "6px",
              marginTop: "6px",
            }}
          >
            {isPendingAddToFavorites || isPendingRemoveFromFavorites ? (
              <Loader size={20} className="animate-spin" />
            ) : data?.song[0]?.is_favorite === 1 ? (
              <Heart
                style={{ cursor: "pointer" }}
                fill="red"
                color="red"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveFromFavorites(data?.song[0]?.id);
                }}
              />
            ) : (
              <Heart
                style={{ cursor: "pointer" }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddToFavorites(data?.song[0]?.id);
                }}
              />
            )}
          </div>

          {data?.song[0]?.strumming_pattern ? (
            <h3
              style={{
                textAlign: "center",
              }}
            >
              {data.song[0].strumming_pattern}
            </h3>
          ) : null}

          {/* ----------------------------------------
              ChordPro
          ---------------------------------------- */}

          <div id="song-content" className={`${minimized ? "minimized" : ""}`}>
            <ChordProRenderer
              content={data?.song[0]?.content}
              showChords={true}
              showDiagrams={false}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Song;
