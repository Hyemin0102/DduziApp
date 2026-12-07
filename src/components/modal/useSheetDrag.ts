import {useMemo, useRef} from 'react';
import {Animated, PanResponder, PanResponderInstance} from 'react-native';

// 이만큼 끌어내리거나(px), 이 속도 이상으로 튕기듯 내리면 닫힘. 아니면 제자리로 복귀
const DISMISS_DISTANCE = 80;
const DISMISS_VELOCITY = 0.8;

/**
 * 바텀시트 손잡이 영역을 아래로 끌어서 닫기.
 * 시트 전체가 아니라 손잡이(+헤더) 영역에만 붙임 — 시트 안 스크롤 목록/버튼 제스처와 안 겹치게.
 * translateY는 시트의 열림/닫힘 애니메이션에 쓰는 값을 그대로 받아서, 끄는 동안 손가락을 따라오게 함
 */
export default function useSheetDrag(
  translateY: Animated.Value,
  onDismiss: () => void,
): PanResponderInstance {
  // PanResponder는 한 번만 만들고, 최신 onDismiss는 ref로 읽음
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  return useMemo(() => {
    const springBack = () =>
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 0,
      }).start();

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 2,
      // 위로는 안 올라가게 (0 아래로만)
      onPanResponderMove: (_, g) => translateY.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > DISMISS_DISTANCE || g.vy > DISMISS_VELOCITY) {
          dismissRef.current();
        } else {
          springBack();
        }
      },
      onPanResponderTerminate: springBack,
    });
  }, [translateY]);
}
