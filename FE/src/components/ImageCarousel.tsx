import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

export default function ImageCarousel({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  if (images.length === 0) return null;

  const current = Math.min(index, images.length - 1);
  const go = (delta: number) => setIndex((current + delta + images.length) % images.length);
  const arrowSx = {
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    bgcolor: "rgba(255,255,255,0.85)",
    "&:hover": { bgcolor: "white" },
  } as const;

  return (
    <Box>
      <Box sx={{ position: "relative", borderRadius: 3, overflow: "hidden", bgcolor: "grey.200" }}>
        <Box
          component="img"
          src={images[current]}
          alt={`${alt} ${current + 1}`}
          sx={{ display: "block", width: "100%", height: { xs: 260, sm: 360, md: 460 }, objectFit: "cover" }}
        />
        {images.length > 1 && (
          <>
            <IconButton aria-label="Previous image" onClick={() => go(-1)} sx={{ ...arrowSx, left: 8 }}>
              <ChevronLeftIcon />
            </IconButton>
            <IconButton aria-label="Next image" onClick={() => go(1)} sx={{ ...arrowSx, right: 8 }}>
              <ChevronRightIcon />
            </IconButton>
            <Box sx={{ position: "absolute", bottom: 12, width: "100%", display: "flex", justifyContent: "center", gap: 1 }}>
              {images.map((_, i) => (
                <Box
                  key={i}
                  onClick={() => setIndex(i)}
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    cursor: "pointer",
                    bgcolor: i === current ? "white" : "rgba(255,255,255,0.5)",
                  }}
                />
              ))}
            </Box>
          </>
        )}
      </Box>
      {images.length > 1 && (
        <Box sx={{ display: "flex", gap: 1, mt: 1, overflowX: "auto" }}>
          {images.map((src, i) => (
            <Box
              key={src}
              component="img"
              src={src}
              alt=""
              onClick={() => setIndex(i)}
              sx={{
                width: 80,
                height: 56,
                objectFit: "cover",
                borderRadius: 1,
                cursor: "pointer",
                border: "2px solid",
                borderColor: i === current ? "primary.main" : "transparent",
                opacity: i === current ? 1 : 0.7,
              }}
            />
          ))}
        </Box>
      )}
    </Box>
  );
}
