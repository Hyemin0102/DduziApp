import React, {createContext, useContext, useRef} from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  Text,
  View,
  ViewProps,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import useSheetDrag from './useSheetDrag';

// hideHandle로 손잡이를 children 쪽에서 직접 그리는 시트(댓글 시트 등)도
// 같은 드래그 닫기를 쓸 수 있게 panHandlers를 내려줌
const SheetDragContext = createContext<ViewProps | null>(null);

/**
 * 이 영역을 아래로 끌면 감싸고 있는 ActionSheetModal이 닫힘.
 * ActionSheetModal 밖(예: 댓글 시트 inline 모드)에서는 그냥 View로 동작
 */
export const SheetDragArea = ({
  style,
  children,
}: Pick<ViewProps, 'style' | 'children'>) => {
  const panHandlers = useContext(SheetDragContext);
  return (
    <View style={style} {...panHandlers}>
      {children}
    </View>
  );
};

/** 기본 손잡이 모양 (드래그 영역 포함) — 위아래 여백까지 잡을 수 있게 터치 영역을 넓힘 */
export const SheetHandle = () => (
  <SheetDragArea style={styles.handleArea}>
    <View style={styles.handle} />
  </SheetDragArea>
);

export interface ActionSheetAction {
  label: string;
  icon?: string;
  onPress: () => void;
  isDestructive?: boolean;
  disabled?: boolean;
  disabledHint?: string;
}

interface ActionSheetModalProps {
  visible: boolean;
  onClose: () => void;
  actions?: ActionSheetAction[];
  children?: React.ReactNode;
  showCancel?: boolean;
  // true면 기본 핸들바를 안 그림 — children 내부에 자체 오버레이(InSheetActionSheet 등)가
  // 덮어야 하는 영역이 핸들바까지 포함될 때, children 쪽에서 직접 핸들을 그리게 하기 위함
  hideHandle?: boolean;
}

const ANIMATION_DURATION = 200;
const SHEET_OFFSET = 400;

const ActionSheetModal: React.FC<ActionSheetModalProps> = ({
  visible,
  onClose,
  actions,
  children,
  showCancel = true,
  hideHandle = false,
}) => {
  const translateY = useRef(new Animated.Value(SHEET_OFFSET)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  // 기존엔 iOS 홈 인디케이터 기준 34px을 고정값으로 썼는데, Android가 targetSdk 36부터
  // edge-to-edge가 강제되면서 제스처 내비게이션 바 영역이 실제 화면 하단까지 그대로 포함돼서
  // 고정값 대신 실제 safe area 하단 inset을 써야 기기별 제스처바/홈 인디케이터 높이에 안 가려짐
  const sheetBottomPadding = Math.max(insets.bottom, 16);
  // 닫힐 때 시트가 화면 밖으로 완전히 내려가도록 실제 높이를 기억 (400보다 큰 시트도 있음)
  const sheetHeight = useRef(SHEET_OFFSET);

  const handleShow = () => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 0,
      }),
    ]).start();
  };

  const animateClose = (callback: () => void) => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: Math.max(SHEET_OFFSET, sheetHeight.current),
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
    ]).start(() => {
      translateY.setValue(SHEET_OFFSET);
      opacity.setValue(0);
      callback();
    });
  };

  const handleActionPress = (action: ActionSheetAction) => {
    if (action.disabled) return;
    animateClose(() => {
      onClose();
      setTimeout(() => {
        action.onPress();
      }, 100);
    });
  };

  const handleClose = () => {
    animateClose(onClose);
  };

  // 손잡이를 아래로 끌어서 닫기
  const drag = useSheetDrag(translateY, handleClose);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
      onShow={handleShow}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.root, {opacity}]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <Animated.View
          onLayout={e => {
            sheetHeight.current = e.nativeEvent.layout.height;
          }}
          style={[
            styles.sheet,
            {paddingBottom: sheetBottomPadding, transform: [{translateY}]},
          ]}>
          <SheetDragContext.Provider value={drag.panHandlers}>
            {!hideHandle && <SheetHandle />}

            {children}

            {actions &&
              actions.map((action, index) => (
                <React.Fragment key={index}>
                  {index > 0 && <View style={styles.divider} />}
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleActionPress(action)}
                    activeOpacity={action.disabled ? 1 : 0.7}>
                    {action.icon && (
                      <Text
                        style={[
                          styles.actionIcon,
                          action.disabled && styles.disabledText,
                        ]}>
                        {action.icon}
                      </Text>
                    )}
                    <View style={styles.actionTextCol}>
                      <Text
                        style={[
                          styles.actionText,
                          action.isDestructive && styles.destructiveText,
                          action.disabled && styles.disabledText,
                        ]}>
                        {action.label}
                      </Text>
                      {action.disabled && action.disabledHint && (
                        <Text style={styles.disabledHintText}>
                          {action.disabledHint}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                </React.Fragment>
              ))}

            {showCancel && (
              <>
                <View style={styles.cancelDivider} />
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleClose}
                  activeOpacity={0.7}>
                  <Text style={styles.cancelText}>취소</Text>
                </TouchableOpacity>
              </>
            )}
          </SheetDragContext.Provider>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  // 손잡이 위아래 여백(기존 margin 12/8)을 padding으로 옮겨서 그 영역까지 드래그로 잡히게
  handleArea: {
    paddingTop: 12,
    paddingBottom: 8,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#ddd',
    borderRadius: 2,
    alignSelf: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingHorizontal: 20,
  },
  actionIcon: {
    fontSize: 20,
  },
  actionTextCol: {
    marginLeft: 12,
    flex: 1,
  },
  actionText: {
    fontSize: 17,
    color: '#000',
  },
  destructiveText: {
    color: '#FF3B30',
  },
  disabledText: {
    color: '#ccc',
  },
  disabledHintText: {
    fontSize: 12,
    color: '#bbb',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginHorizontal: 20,
  },
  cancelDivider: {
    height: 8,
    backgroundColor: '#f5f5f5',
  },
  cancelButton: {
    alignItems: 'center',
    padding: 16,
  },
  cancelText: {
    fontSize: 17,
    color: '#191919',
    fontWeight: '600',
  },
});

export default ActionSheetModal;
