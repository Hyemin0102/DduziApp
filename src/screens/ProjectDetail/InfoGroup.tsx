import React from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import * as S from './ProjectDetailScreen.styles';

// 뜨개 정보 항목 헤더 — 줄 전체가 추가 버튼("실 +"), 누르면 추가 시트.
// (›는 다른 화면으로 이동하는 느낌이라 +로 표시)
// onPress가 없으면(남의 프로젝트, 입력 중, 더 추가할 게 없음) 아이콘 없이 라벨만.
// 비어 있는 항목은 라벨을 연하게(+는 항상 연회색) — 빈 줄이 튀지 않고, 채운 항목과 구분되게
export const InfoLabelRow = ({
  label,
  empty,
  onPress,
  onInfo,
}: {
  label: string;
  empty?: boolean;
  onPress?: () => void;
  onInfo?: () => void; // 있으면 라벨 옆에 ⓘ (마이페이지 "뜨지 응원"과 같은 모양)
}) => (
  <S.InfoLabelRow onPress={onPress} disabled={!onPress} activeOpacity={0.6}>
    <S.InfoLabelLeft>
      <S.InfoRowTitle empty={empty}>{label}</S.InfoRowTitle>
      {!!onInfo && (
        <TouchableOpacity onPress={onInfo} hitSlop={10} activeOpacity={0.6}>
          <Icon name="info" size={13} color="#999" />
        </TouchableOpacity>
      )}
    </S.InfoLabelLeft>
    {!!onPress && <Icon name="plus" size={18} color="#bbb" />}
  </S.InfoLabelRow>
);

// 입력된 항목들을 라벨 바로 아래 연한 박스로 묶고, 항목 사이는 옅은 구분선.
// null/false 자식은 자동으로 빠지고, 남는 게 없으면 아무것도 안 그림 (빈 항목은 라벨 줄만)
export const InfoGroup = ({children}: {children: React.ReactNode}) => {
  const items = React.Children.toArray(children);
  if (items.length === 0) return null;
  return (
    <S.InfoGroupBox>
      <S.InfoGroupCard>
        {items.map((child, i) => (
          <React.Fragment key={i}>
            {i > 0 && <S.InfoGroupDivider />}
            {child}
          </React.Fragment>
        ))}
      </S.InfoGroupCard>
    </S.InfoGroupBox>
  );
};

// 뜨개 정보 한 줄 — 누르는 동안 줄 배경이 박스보다 조금 진해져 "누를 수 있는 줄"임을 알려줌
// (아이콘 없이 편집 가능함을 전달). 모서리는 감싸는 박스(InfoGroupCard)가 잘라줌
type PressableRowProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
};

export const PressableRow = ({style, ...rest}: PressableRowProps) => (
  <Pressable
    {...rest}
    style={({pressed}) => [
      rowStyles.row,
      style,
      pressed && !rest.disabled && rowStyles.pressed,
    ]}
  />
);

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  pressed: {backgroundColor: '#ececee'},
});
