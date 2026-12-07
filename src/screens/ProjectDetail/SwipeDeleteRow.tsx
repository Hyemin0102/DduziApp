import React, {useRef} from 'react';
import {StyleSheet, TouchableOpacity} from 'react-native';
import ReanimatedSwipeable, {
  SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Reanimated, {
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/Feather';

const ACTION_WIDTH = 72;

// 뜨개 정보 한 줄을 왼쪽으로 밀면 오른쪽에서 휴지통이 나옴 (iOS/Android 공통).
// ✕ 버튼 대신 쓰는 삭제 방식 — 휴지통 탭 자체가 명시적인 동작이라 여기선 확인 없이 바로 onDelete.
// 스와이프를 모르는 사용자를 위해 각 줄은 길게 누르기로도 (확인 후) 삭제할 수 있게 호출부에서 처리
export default function SwipeDeleteRow({
  enabled,
  onDelete,
  children,
}: {
  enabled: boolean;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<SwipeableMethods>(null);
  if (!enabled) return <>{children}</>;

  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={2}
      rightThreshold={ACTION_WIDTH / 2}
      overshootRight={false}
      renderRightActions={(_progress, drag) => (
        <DeleteAction
          drag={drag}
          onPress={() => {
            ref.current?.close();
            onDelete();
          }}
        />
      )}>
      {children}
    </ReanimatedSwipeable>
  );
}

function DeleteAction({
  drag,
  onPress,
}: {
  drag: SharedValue<number>;
  onPress: () => void;
}) {
  // 줄이 밀린 만큼 휴지통이 오른쪽 밖에서 따라 들어옴
  const style = useAnimatedStyle(() => ({
    transform: [{translateX: drag.value + ACTION_WIDTH}],
  }));
  return (
    <Reanimated.View style={[styles.action, style]}>
      <TouchableOpacity
        style={styles.button}
        onPress={onPress}
        activeOpacity={0.8}
        accessibilityLabel="삭제">
        <Icon name="trash-2" size={18} color="#fff" />
      </TouchableOpacity>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  action: {width: ACTION_WIDTH},
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF3B30',
  },
});
