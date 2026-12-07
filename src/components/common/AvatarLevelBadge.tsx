import React from 'react';
import {Image, ImageSourcePropType, View} from 'react-native';

// 원본 SVG(경로 좌표 약 5만 개)를 목록마다 그리면 무거워서 PNG로 교체.
// 크기는 가장 큰 아바타(96pt)에서 보이는 크기 × 3배 기준 — 더 큰 아바타에 쓰면 다시 뽑을 것
// 캔버스 비율은 SVG와 같음 (1: 1:1, 2: 91:64, 3: 80:95)
const LEVEL_BADGES: Record<1 | 2 | 3, ImageSourcePropType> = {
  1: require('@/assets/images/badge/knit_level_1.png'),
  2: require('@/assets/images/badge/knit_level_2.png'),
  3: require('@/assets/images/badge/knit_level_3.png'),
};

interface AvatarLevelBadgeProps {
  /** 감싸는 아바타(children)의 지름(px). 기존 ProfileImage 등에 쓰던 값 그대로 */
  size: number;
  /** null/undefined면 뱃지를 아예 안 그림(응원 등급 없음 또는 비공개 처리는 호출부에서 결정) */
  level?: 1 | 2 | 3 | null;
  children: React.ReactNode;
}

const AvatarLevelBadge: React.FC<AvatarLevelBadgeProps> = ({
  size,
  level,
  children,
}) => {
  if (!level) return <>{children}</>;

  const source = LEVEL_BADGES[level];

  // 레벨마다 실제 아트(실뭉치/뜨개 패치/목도리)의 모양과 붙는 위치가 달라서
  // 레벨별로 별도 사이징·포지셔닝을 둠 (기존처럼 비율 하나로 공유 불가)
  if (level === 1) {
    // 1단계: 실뭉치, 아바타 오른쪽 하단에 작게 걸침
    const badgeSize = Math.round(size * 0.38);
    const offset = Math.round(badgeSize * 0.12);
    return (
      <View style={{width: size, height: size}}>
        {children}
        <View
          style={{position: 'absolute', right: -offset, bottom: -offset}}
          pointerEvents="none">
          <Image
            source={source}
            style={{width: badgeSize, height: badgeSize}}
            resizeMode="contain"
          />
        </View>
      </View>
    );
  }

  if (level === 2) {
    // 2단계: 뜨개 패치, 아바타 하단 중앙에 걸쳐서 붙음
    const badgeWidth = Math.round(size * 1.2);
    const badgeHeight = Math.round((badgeWidth * 64) / 91);
    return (
      <View style={{width: size, height: size}}>
        {children}
        <View
          style={{
            position: 'absolute',
            left: Math.round((size - badgeWidth) / 8),
            bottom: -Math.round(badgeHeight * 0.2),
          }}
          pointerEvents="none">
          <Image
            source={source}
            style={{width: badgeWidth, height: badgeHeight}}
            resizeMode="contain"
          />
        </View>
      </View>
    );
  }

  // 3단계: 목도리, 아바타 전체를 두르도록 원보다 크게 중앙 정렬
  const wrapSize = Math.round(size * 1.3);
  const wrapOffset = Math.round((wrapSize - size) / 2);
  return (
    <View style={{width: size, height: size}}>
      {children}
      <View
        style={{
          position: 'absolute',
          left: -wrapOffset,
          top: -wrapOffset + 4,
          width: wrapSize,
          height: wrapSize,
        }}
        pointerEvents="none">
        <Image
          source={source}
          style={{width: wrapSize, height: wrapSize}}
          resizeMode="contain"
        />
      </View>
    </View>
  );
};

export default AvatarLevelBadge;
