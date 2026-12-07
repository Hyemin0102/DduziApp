import styled from '@emotion/native';
import FastImage from 'react-native-fast-image';

export const Container = styled.View`
  flex: 1;
  background-color: #fff;
`;

export const Center = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
`;

export const Section = styled.View`
  padding-horizontal: 20px;
  padding-vertical: 16px;
  border-bottom-width: 6px;
  border-bottom-color: #f5f5f5;
`;

export const TitleRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
`;

export const Title = styled.Text`
  font-size: 22px;
  font-weight: 700;
  color: #111;
  flex: 1;
  margin-right: 12px;
`;

export const Date = styled.Text`
  font-size: 13px;
  color: #999;
  margin-bottom: 4px;
`;

export const BadgeRow = styled.View`
  flex-direction: row;
  gap: 6px;
  flex-wrap: wrap;
`;

export const StatusBadge = styled.View<{
  variant:
    | 'planned'
    | 'in_progress'
    | 'completed'
    | 'public'
    | 'private'
    | 'on'
    | 'off';
}>`
  padding-horizontal: 10px;
  padding-vertical: 5px;
  border-radius: 12px;
  background-color: ${({variant}) => {
    switch (variant) {
      case 'planned':
        return '#ede7f6';
      case 'in_progress':
        return '#fff8e1';
      case 'completed':
        return '#e8f5e9';
      case 'public':
        return '#e3f2fd';
      case 'private':
        return '#f5f5f5';
      case 'on':
        return '#e3f2fd';
      case 'off':
        return '#f5f5f5';
    }
  }};
`;

export const StatusText = styled.Text<{
  variant:
    | 'planned'
    | 'in_progress'
    | 'completed'
    | 'public'
    | 'private'
    | 'on'
    | 'off';
}>`
  font-size: 13px;
  font-weight: 600;
  color: ${({variant}) => {
    switch (variant) {
      case 'planned':
        return '#7e57c2';
      case 'in_progress':
        return '#f59e0b';
      case 'completed':
        return '#4CAF50';
      case 'public':
        return '#1e88e5';
      case 'private':
        return '#999';
      case 'on':
        return '#1e88e5';
      case 'off':
        return '#999';
    }
  }};
`;

export const Label = styled.Text`
  font-size: 14px;
  font-weight: 600;
  color: #555;
  margin-bottom: 8px;
`;

export const Body = styled.Text`
  font-size: 15px;
  color: #333;
  line-height: 22px;
`;

export const ProjectDate = styled.View`
  padding-top: 32px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

export const StatusDateGroup = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 8px;
  flex-shrink: 1;
`;

export const SaveBadge = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  gap: 4px;
  background-color: #f7f7f7;
  border-width: 1px;
  border-color: #dbdbdb;
  border-radius: 8px;
  padding: 4px 10px 4px 6px;
`;

export const SaveBadgeText = styled.Text`
  font-size: 11px;
  color: #666666;
`;

export const Link = styled.Text`
  font-size: 15px;
  color: #191919;
  line-height: 22px;
  text-decoration-line: underline;
  flex-shrink: 1;
`;

export const PlaceholderText = styled.Text`
  font-size: 15px;
  color: #bbb;
  line-height: 22px;
`;

export const LogItem = styled.View<{isEditable?: boolean}>`
  margin-bottom: 12px;
  background-color: ${({isEditable}) => (isEditable ? '#fff' : '#fafafa')};
  border-width: ${({isEditable}) => (isEditable ? '1px' : '0px')};
  border-color: #e5e5e5;
  padding: 12px;
  border-radius: 8px;
`;

export const LogDate = styled.Text`
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
`;

export const LogContent = styled.Text`
  font-size: 14px;
  color: #333;
  line-height: 20px;
`;

export const LogInputWrapper = styled.View<{isFocused: boolean}>`
  margin-top: 6px;
  background-color: ${({isFocused}) => (isFocused ? '#fff' : 'transparent')};
  border-radius: ${({isFocused}) => (isFocused ? '8px' : '0px')};
  border-width: ${({isFocused}) => (isFocused ? '1px' : '0px')};
  border-color: #e9e9e7;
  padding: ${({isFocused}) => (isFocused ? '8px' : '0px')};
`;

export const LogInput = styled.TextInput`
  font-size: 14px;
  color: #000;
  //background: red;
  text-align-vertical: center;
  padding: 0px;
`;

export const LogEditItem = styled.View`
  margin-bottom: 12px;
  background-color: #fff;
  border-width: 1px;
  border-color: #e5e5e5;
  padding: 12px;
  border-radius: 8px;
`;

export const LogEditHeader = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
`;

export const PostHeaderRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
`;

export const InfoHeaderRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  //margin-bottom: 12px;
  margin-top: 20px;
`;

export const AddButton = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  background-color: #191919;
  padding-horizontal: 12px;
  padding-vertical: 6px;
  border-radius: 16px;
  gap: 4px;
`;

export const AddButtonText = styled.Text`
  color: #fff;
  font-size: 13px;
  font-weight: 600;
`;

export const EmptyPosts = styled.View`
  align-items: center;
  padding-vertical: 24px;
  gap: 12px;
`;

export const EmptyText = styled.Text`
  font-size: 14px;
  color: #999;
`;

export const EmptyAddButton = styled.TouchableOpacity`
  background-color: #191919;
  padding-horizontal: 20px;
  padding-vertical: 10px;
  border-radius: 20px;
`;

export const EmptyAddButtonText = styled.Text`
  color: #fff;
  font-size: 14px;
  font-weight: 600;
`;

export const PostCard = styled.View`
  background-color: #fafafa;
  border-radius: 12px;
  overflow: hidden;
`;

export const PostImageWrapper = styled.View<{width: number}>`
  width: ${({width}) => width}px;
  height: 220px;
  position: relative;
`;

export const PostImage = styled(FastImage)`
  width: 100%;
  height: 100%;
`;

export const PostImageCarouselWrapper = styled.View`
  position: relative;
  height: 220px;
`;

export const PostImageCounter = styled.Text`
  position: absolute;
  bottom: 12px;
  right: 14px;
  background-color: rgba(0, 0, 0, 0.6);
  padding: 4px 10px;
  border-radius: 12px;
  color: #fff;
  font-size: 12px;
`;

export const PostContent = styled.Text`
  font-size: 14px;
  color: #333;
  padding: 12px;
  padding-bottom: 10px;
  line-height: 20px;
`;

export const PostMore = styled.Text`
  font-size: 14px;
  color: #999;
  padding-horizontal: 12px;
  padding-bottom: 10px;
`;

export const PostDate = styled.Text`
  font-size: 12px;
  color: #999;
  padding-horizontal: 12px;
  padding-bottom: 10px;
`;

export const CompleteButton = styled.TouchableOpacity`
  margin: 20px;
  background-color: #191919;
  padding: 16px;
  border-radius: 12px;
  align-items: center;
`;

export const CompleteButtonText = styled.Text`
  color: #fff;
  font-size: 16px;
  font-weight: 600;
`;

export const Overlay = styled.TouchableOpacity`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: flex-end;
`;

export const ActionSheet = styled.View`
  background-color: #fff;
  border-top-left-radius: 20px;
  border-top-right-radius: 20px;
  padding-bottom: 34px;
`;

export const ActionSheetHandle = styled.View`
  width: 40px;
  height: 4px;
  background-color: #ddd;
  border-radius: 2px;
  align-self: center;
  margin-top: 12px;
  margin-bottom: 8px;
`;

export const ActionSheetBtn = styled.TouchableOpacity`
  padding: 16px 20px;
  flex-direction: row;
  align-items: center;
`;

export const ActionSheetIcon = styled.Text`
  font-size: 20px;
  margin-right: 12px;
`;

export const ActionSheetText = styled.Text`
  font-size: 17px;
  color: #000;
`;

export const ActionSheetDivider = styled.View`
  height: 1px;
  background-color: #eee;
  margin-horizontal: 20px;
`;

export const DestructiveText = styled.Text`
  font-size: 17px;
  color: #ff3b30;
`;

export const CancelBtn = styled.TouchableOpacity`
  border-top-width: 8px;
  border-top-color: #f5f5f5;
  justify-content: center;
  padding: 16px;
`;

export const CancelText = styled.Text`
  font-size: 17px;
  color: #191919;
  font-weight: 600;
  text-align: center;
`;

export const SubmitText = styled.Text`
  font-size: 15px;
  font-weight: 600;
  color: #191919;
`;

// ─── SNS 스타일 상단 영역 ─────────────────────────────────

export const PostArea = styled.View`
  padding: 20px 20px 16px;
  border-bottom-width: 6px;
  border-bottom-color: #f5f5f5;
  position: relative;
`;

export const PostAreaDivider = styled.View`
  height: 0.5px;
  background-color: #f0f0f0;
  margin-vertical: 12px;
`;

export const TitleInput = styled.TextInput`
  font-size: 20px;
  font-weight: 700;
  color: #111;
  padding: 0;
  line-height: 28px;
`;

export const DescriptionInput = styled.TextInput`
  font-size: 15px;
  color: #333;
  line-height: 24px;
  min-height: 72px;
  padding: 0;
`;

// export const MetaRow = styled.View`
//   margin-top: 10px;
// `;

export const ActionSheetTrigger = styled.TouchableOpacity`
  flex-shrink: 0;
  padding: 4px;
  margin-top: 2px;
`;

export const SaveToast = styled.TouchableOpacity`
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 24px;
  background-color: rgba(25, 25, 25, 0.95);
  border-radius: 12px;
  padding: 16px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

export const SaveToastText = styled.Text`
  flex: 1;
  color: #fff;
  font-size: 14px;
  margin-right: 12px;
`;

export const SaveToastAction = styled.Text`
  color: #fff;
  font-size: 14px;
`;

// ─── 상태 설정 섹션 (B 방식: 행 + 토글) ──────────────────

/**
 * 뜨개 상태 + 게시물 공개 여부를 담는 섹션
 * 각 항목은 MetaRowItem으로 구성
 */
export const MetaSection = styled.View`
  border-bottom-width: 6px;
  border-bottom-color: #f5f5f5;
  padding-horizontal: 20px;
`;

/** 각 설정 행: 라벨(왼쪽) + 컨트롤(오른쪽) */
export const MetaRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding-vertical: 14px;
  border-bottom-width: 0.5px;
  border-bottom-color: #f0f0f0;
`;

/** 라벨 + 부연설명을 세로로 쌓는 왼쪽 영역 */
export const MetaRowLeft = styled.View`
  flex: 1;
`;

export const MetaRowTitle = styled.Text`
  font-size: 14px;
  font-weight: 600;
  color: #555;
`;

export const MetaRowSub = styled.Text`
  font-size: 12px;
  color: #bbb;
`;

// ─── 정보 섹션 (실·바늘·도안) ─────────────────────────────

// padding-bottom: 마지막에 보이는 항목이 무엇이든(남의 프로젝트는 빈 항목이 숨겨짐) 섹션 끝 여백
export const InfoSection = styled.View`
  border-bottom-width: 6px;
  border-bottom-color: #f5f5f5;
  padding-horizontal: 20px;
  padding-bottom: 12px;
  //background: yellow;
`;

export const InfoRow = styled.View`
  flex-direction: row;
  align-items: flex-start;
  gap: 12px;
`;

export const InfoContent = styled.View`
  flex: 1;
`;

export const InfoLabel = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: #666;
`;

export const InfoValue = styled.Text`
  font-size: 14px;
  color: #444;
  line-height: 20px;
`;

export const InfoPlaceholder = styled.Text`
  font-size: 14px;
  color: #ccc;
`;

export const InfoInput = styled.TextInput`
  font-size: 14px;
  color: #333;
  padding: 0;
  line-height: 20px;
  //flex-wrap: wrap;
`;

// 실/바늘 직접 입력 중 — 테두리로 입력 영역을 드러냄
// iOS 여러 줄 TextInput은 line-height를 주면 글자가 줄 높이 아래쪽에 붙어서 내려가 보임 → line-height 없이
// 위/아래 패딩으로 높이(42px)를 맞춤: 테두리 1 + 12 + 글자 약 17 + 11 + 테두리 1
export const InfoInputBordered = styled.TextInput`
  font-size: 14px;
  color: #333;
  min-height: 42px;
  margin-bottom: 14px;
  padding: 12px 12px 11px;
  text-align-vertical: top;
  border-radius: 10px;
  border-width: 1px;
  border-color: #191919;
  background-color: #fff;
`;

/** 연한 박스(InfoGroupCard) 안에서 직접 입력 중인 줄 — 박스 배경 그대로, 다른 줄과 같은
 *  여백/글자라서 줄이 그 자리에서 바로 입력칸이 되는 느낌 (커서·placeholder로 입력 중임을 표시) */
export const InfoInlineInput = styled.TextInput`
  font-size: 14px;
  color: #444;
  min-height: 44px;
  padding: 12px 14px;
  text-align-vertical: center;
`;

/** 뜨개 정보 제목 아래 안내 (내 프로젝트만) */
export const InfoSectionHint = styled.Text`
  font-size: 12px;
  color: #aaa;
  margin-top: -4px;
`;

/** 뜨개 정보 항목 헤더 — 줄 전체가 버튼 (라벨 + 오른쪽 화살표) */
export const InfoLabelRow = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
`;

export const InfoLabelLeft = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 4px;
`;

// 항목 라벨은 굵게, 아래 목록(14px 보통 굵기)과 위계 구분
export const InfoRowTitle = styled.Text<{empty?: boolean}>`
  font-size: 14px;
  font-weight: ${({empty}) => (empty ? '500' : '700')};
  color: ${({empty}) => (empty ? '#999' : '#191919')};
`;

/** 도안 PDF 아래 안내 — 공개 프로젝트여도 PDF는 작성자에게만 보임 */
export const PdfPrivateHint = styled.Text`
  font-size: 12px;
  color: #aaa;
  margin-top: -8px;
  margin-bottom: 14px;
`;

// 라벨 바로 아래 입력된 항목 묶음: 테두리 없는 연한 박스, 안은 옅은 구분선으로 항목 구분
export const InfoGroupBox = styled.View`
  flex-direction: row;
  margin-top: -4px;
  margin-bottom: 2px;
`;

export const InfoGroupCard = styled.View`
  flex: 1;
  border-radius: 12px;
  background-color: #f7f7f8;
  overflow: hidden;
`;

export const InfoGroupDivider = styled.View`
  height: 1px;
  margin-horizontal: 14px;
  background-color: #ececec;
`;

export const LinkRow = styled.View`
  flex-direction: row;
  align-items: flex-start;
  gap: 8px;
`;

// ─── 뜨개 로그 타임라인 ───────────────────────────────────

export const LogTimelineRow = styled.View`
  flex-direction: row;
`;

export const LogTimelineDotCol = styled.View`
  width: 20px;
  align-items: center;
`;

export const LogTimelineDot = styled.View<{active?: boolean}>`
  width: 9px;
  height: 9px;
  border-radius: 5px;
  background-color: ${({active}) => (active ? '#191919' : '#c8c8c8')};
  margin-top: 3px;
`;

export const LogTimelineLine = styled.View`
  flex: 1;
  width: 1.5px;
  background-color: #e5e5e5;
  margin-top: 6px;
  margin-bottom: 0px;
`;

export const LogTimelineContent = styled.View`
  flex: 1;
  padding-left: 10px;
  padding-bottom: 20px;
`;

export const LogTimelineDateRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
`;

export const LogTimelineDate = styled.Text<{active?: boolean}>`
  font-size: 12px;
  font-weight: ${({active}) => (active ? '700' : '500')};
  color: ${({active}) => (active ? '#191919' : '#999')};
`;

// ─── 게시물 날짜 배지 ─────────────────────────────────────

export const PostDateRow = styled.View`
  flex-direction: row;
  align-items: center;
  padding: 10px 12px 4px;
  gap: 6px;
`;

export const PostDateText = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: #191919;
`;

// 좋아요 상태/댓글 수 — 탭 인터랙션 없이 표시만(카드 전체가 이미 상세로 이동하는 터치 영역).
// PostDateRow 맨 오른쪽 끝에 붙고, 그 행의 align-items: center로 세로 중앙 정렬됨
export const PostStatsRow = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 6px;
  margin-left: auto;
`;

export const PostStatItem = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 4px;
`;

export const PostStatText = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: #666;
`;

export const ViewAllButton = styled.TouchableOpacity`
  margin-top: 16px;
  padding-vertical: 11px;
  align-items: center;
  border-radius: 10px;
  background-color: #f5f5f5;
`;

export const ViewAllButtonText = styled.Text`
  font-size: 13px;
  color: #555;
  font-weight: 600;
`;

export const LoadingOverlay = styled.View`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.35);
  justify-content: center;
  align-items: center;
  z-index: 999;
`;

export const LogActionRow = styled.View`
  flex-direction: row;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
`;

export const LogSaveButton = styled.TouchableOpacity`
  padding: 4px 12px;
  background-color: #191919;
  border-radius: 6px;
`;

export const LogSaveText = styled.Text`
  font-size: 13px;
  color: #fff;
`;

export const LogCancelButton = styled.TouchableOpacity`
  padding: 4px 12px;
`;

export const LogCancelText = styled.Text`
  font-size: 13px;
  color: #999;
`;

export const LogIconRow = styled.View`
  flex-direction: row;
  gap: 8px;
  align-items: center;
`;

// ─── 대표이미지 ─────────────────────────────────────────────

export const TitleWithThumbnailRow = styled.View`
  flex-direction: row;
  align-items: flex-start;
  gap: 12px;
`;

export const ThumbnailWrapper = styled.TouchableOpacity`
  position: relative;
`;

export const ThumbnailImage = styled(FastImage)`
  width: 64px;
  height: 64px;
  border-radius: 12px;
  background-color: #f0f0f0;
`;

export const ThumbnailPlaceholder = styled.View`
  width: 64px;
  height: 64px;
  border-radius: 12px;
  background-color: #f5f5f5;
  align-items: center;
  justify-content: center;
  border-width: 1.5px;
  border-color: #e8e8e8;
  border-style: dashed;
`;

export const ThumbnailEditBadge = styled.View`
  position: absolute;
  bottom: -4px;
  right: -4px;
  width: 20px;
  height: 20px;
  border-radius: 10px;
  background-color: #191919;
  align-items: center;
  justify-content: center;
`;

export const TitleInputFlex = styled.TextInput`
  font-size: 20px;
  font-weight: 700;
  color: #111;
  padding: 0;
  line-height: 28px;
  flex: 1;
`;

export const TitleFlex = styled.Text`
  font-size: 22px;
  font-weight: 700;
  color: #111;
  flex: 1;
`;

// ─── 상태 세그먼트 컨트롤 ────────────────────────────────────

export const StatusSegment = styled.View`
  flex-direction: row;
  gap: 6px;
`;

export const StatusSegmentButton = styled.TouchableOpacity<{active: boolean}>`
  padding-horizontal: 14px;
  padding-vertical: 6px;
  border-radius: 20px;
  background-color: ${({active}) => (active ? '#191919' : '#f0f0f0')};
`;

export const StatusSegmentText = styled.Text<{active: boolean}>`
  font-size: 13px;
  font-weight: 600;
  color: ${({active}) => (active ? '#fff' : '#999')};
`;

/** 공개 설정 요약 줄 — 탭하면 바텀시트 */
export const VisibilityRow = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding-vertical: 14px;
`;

/** 공개 상태 아이콘 — 둥근 정사각형, 연회색 배경 */
export const VisibilityIcon = styled.View`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  align-items: center;
  justify-content: center;
  background-color: #f2f2f2;
`;

/** 바텀시트 상단 제목 */
export const SheetTitle = styled.Text`
  font-size: 16px;
  font-weight: 700;
  color: #191919;
  padding-top: 4px;
  padding-bottom: 8px;
`;

// ─── 날짜 선택 행 ────────────────────────────────────────────

export const DateRow = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 8px;
  padding-top: 2px;
  padding-bottom: 14px;
`;

export const DateChip = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  gap: 5px;
  padding-vertical: 5px;
`;

export const DateChipText = styled.Text`
  font-size: 13px;
  color: #555;
`;

export const DateRangeSep = styled.Text`
  font-size: 12px;
  color: #bbb;
`;

// ─── 게시물 이미지 선택 모달 ─────────────────────────────────

export const PostImagePickerOverlay = styled.View`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: flex-end;
`;

export const PostImagePickerSheet = styled.SafeAreaView`
  background-color: #fff;
  border-top-left-radius: 20px;
  border-top-right-radius: 20px;
  max-height: 70%;
`;

export const PostImagePickerHeader = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom-width: 1px;
  border-bottom-color: #f0f0f0;
`;

export const PostImagePickerTitle = styled.Text`
  font-size: 16px;
  font-weight: 600;
  color: #111;
`;

export const PostImageGrid = styled.View`
  padding: 12px;
  gap: 4px;
`;

export const PostImageThumb = styled.TouchableOpacity`
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  background-color: #f0f0f0;
`;
