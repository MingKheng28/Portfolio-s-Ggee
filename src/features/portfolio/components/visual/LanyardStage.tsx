"use client";

import dynamic from "next/dynamic";
import Image from "next/image";

type LanyardStageProps = {
  frontImage: string;
  backImage: string;
  strapImage: string;
  portraitImage?: string;
};

const Lanyard = dynamic(() => import("./Lanyard"), {
  ssr: false,
  loading: () => <div className="lanyard-stage__loading" aria-hidden="true" />
});

export function LanyardStage({ frontImage, backImage, strapImage, portraitImage }: LanyardStageProps) {
  return (
    <div
      className="lanyard-stage"
      role="group"
      aria-label="Thẻ portfolio trên dây đeo burgundy"
      aria-describedby="lanyard-hint"
    >
      <Lanyard
        frontImage={frontImage}
        backImage={backImage}
        portraitImage={portraitImage}
        strapImage={strapImage}
        imageFit="cover"
        cardColor="#FAF7F3"
        orientation="portrait"
        finish="glossy"
        cornerRadius={0.35}
        size={0.603}
        anchor="left"
        strapLength={0.58}
        strapColor="#580F25"
        strapWidth={0.82}
        metal="silver"
        gravity={0.9}
        damping={0.66}
        elasticity={0.34}
        breeze={0.12}
        interactive
        intro
        className="lanyard-stage__canvas"
      />
      <div className="lanyard-stage__fallback" aria-hidden="true">
        <span className="lanyard-stage__fallback-strap">
          <span className="lanyard-stage__fallback-clasp" />
        </span>
        <div className="lanyard-stage__fallback-card">
          <Image
            src={frontImage}
            alt=""
            width={1024}
            height={1624}
            priority
          />
          {portraitImage && (
            <Image
              className="lanyard-stage__fallback-portrait"
              src={portraitImage}
              alt=""
              width={264}
              height={298}
              sizes="(max-width: 760px) 10vw, 84px"
              priority
            />
          )}
        </div>
      </div>
      <p className="lanyard-stage__hint" id="lanyard-hint">Kéo thẻ để xoay · Lên / xuống để đổi lớp</p>
      <span className="sr-only">Nhấn Tab đến thẻ, rồi nhấn Enter hoặc phím cách để lật. Kéo lên hoặc xuống để đưa thẻ ra trước hoặc sau nội dung. Nội dung mặt thẻ có thể đổi trong cấu hình portfolio.</span>
    </div>
  );
}
