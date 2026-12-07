import styled from '@emotion/native';

export const Title = styled.Text`
  font-size: 20px;
  font-weight: 700;
  color: #191919;
  margin-bottom: 12px;
`;

export const Body = styled.Text`
  font-size: 14px;
  color: #444;
  line-height: 22px;
`;

export const BulletRow = styled.View`
  flex-direction: row;
  gap: 8px;
  margin-top: 10px;
`;

export const BulletDot = styled.Text`
  font-size: 14px;
  color: #999;
  line-height: 22px;
`;

export const BadgeShowcase = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-around;
  row-gap: 24px;
  margin-top: 24px;
`;

export const BadgeItem = styled.View`
  align-items: center;
  gap: 8px;
`;

export const BadgeItemLabel = styled.Text`
  font-size: 13px;
  color: #666;
  margin-top: 10px;
  //border: 1px solid red;
`;

export const AvatarPreview = styled.View`
  width: 96px;
  height: 96px;
  border-radius: 48px;
  background-color: #f1f1ef;
`;
