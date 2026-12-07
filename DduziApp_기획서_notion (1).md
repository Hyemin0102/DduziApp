# DduziApp 기획서

뜨개질 프로젝트를 관리하고 공유하는 뜨개 커뮤니티 앱

> 최종 업데이트: 2026-11-18 (main 브랜치 기준)

---

## 1. 서비스 개요

**서비스명:** 뜨지(Dduzi)

나의 뜨개 프로젝트와 실·바늘을 기록하고, 다른 사람의 작업을 둘러보며 좋아요·댓글로 소통하는 SNS형 뜨개 관리 앱

### 핵심 가치

- 뜨개 프로젝트를 예정 → 진행 중 → 완료 단계로 관리하고, 진행 과정을 게시물과 로그로 기록
- 실·바늘을 서랍장에 보관하고 프로젝트에 연결해 사용량까지 관리
- 공개 피드·검색·둘러보기로 다른 사람의 작업을 탐색하고 뜨개함에 저장
- 좋아요·댓글·알림으로 사용자 간 소통

### 기술 스택

| 분류          | 기술                                                                 |
| ------------- | -------------------------------------------------------------------- |
| 앱 프레임워크 | React Native 0.79 (TypeScript), React 19                             |
| 스타일링      | Emotion Native (CSS-in-JS), 일부 StyleSheet                          |
| 네비게이션    | React Navigation v7 (Native Stack + Bottom Tab)                      |
| 백엔드/DB     | Supabase (PostgreSQL, RLS, RPC, Edge Functions, Storage)             |
| 인증          | 카카오, 구글, 애플 로그인 → Supabase signInWithIdToken               |
| 푸시 알림     | Firebase Cloud Messaging + Notifee                                   |
| 이미지/파일   | Supabase Storage, image-picker / image-crop-picker, FastImage        |
| 도안 PDF      | react-native-document-picker, react-native-pdf                       |
| 인앱 결제     | react-native-iap (응원하기)                                          |
| 광고          | Google Mobile Ads (네이티브 광고)                                    |
| 분석          | Mixpanel                                                             |
| 외부 데이터   | Ravelry API (실 검색·상세, Edge Function 경유)                       |

### 환경

| 환경 | Supabase 프로젝트 |
| ---- | ----------------- |
| dev  | dduzi             |
| prod | dduzi_prod        |

### 기능 플래그 (`src/constants/feature.constant.ts`)

| 플래그                     | 현재 값 | 설명                                                                 |
| -------------------------- | ------- | -------------------------------------------------------------------- |
| DRAWER_TAB_ENABLED         | true    | 서랍장(실/바늘) 탭. Ravelry 실 Edge Function prod 배포 전까지 스토어 빌드에서는 false |
| PATTERN_SEARCH_TAB_ENABLED | false   | Ravelry 도안 탐색 탭. 재오픈 시점 미정                               |

---

## 2. 전체 페이지 구조

### 2.1 네비게이션 계층도

```
RootStack
├─ [비로그인]
│   ├─ Onboarding              # 온보딩 슬라이드
│   └─ AuthStack
│       └─ Login               # 카카오/구글/애플 로그인
│
├─ [약관 미동의] TermsAgreement  # 계정 기준 약관 동의
├─ [신규 유저] Profile           # 최초 프로필 설정
│
└─ [로그인 후] TabNavigator
    ├─ HomeTab (홈) → HomeStack
    │   ├─ HomeMain             # 공개 피드
    │   ├─ Search               # 검색 + 둘러보기
    │   ├─ Notifications        # 알림 목록
    │   ├─ PostsMain            # 타 사용자 프로필(게시물 그리드)
    │   ├─ PostDetail
    │   ├─ ProjectDetail / ProjectLogsAll / ProjectPostsAll / PdfViewer
    │   ├─ CreatePostForProject
    │   ├─ ProfileEdit
    │   └─ (서랍장 상세 화면들*)
    │
    ├─ ExploreTab (도안 탐색, 현재 비활성) → ExploreStack
    │   ├─ ExploreMain / PatternDetail / PatternNotes
    │
    ├─ PostTab (내 뜨개) → PostsStack
    │   ├─ PostsMain            # 내 게시물 그리드
    │   ├─ PostDetail / CreatePostForProject / ProfileEdit
    │   ├─ ProjectDetail / ProjectLogsAll / ProjectPostsAll / PdfViewer
    │   └─ (서랍장 상세 화면들*)
    │
    ├─ ProjectsTab (프로젝트) → ProjectsStack
    │   ├─ ProjectsMain         # 프로젝트 목록 + 뜨개함
    │   ├─ ProjectDetail / ProjectLogsAll / ProjectPostsAll / PdfViewer
    │   ├─ CreatePostForProject / PostDetail / PostsMain / ProfileEdit
    │   └─ (서랍장 상세 화면들*)
    │
    ├─ DrawerTab (서랍장, 플래그) → DrawerStack
    │   ├─ DrawerMain           # 실 / 바늘 탭
    │   ├─ ProjectDetail
    │   └─ (서랍장 상세 화면들*)
    │
    └─ MyPageTab (마이페이지) → MyPageStack
        ├─ MyPageMain
        ├─ ProfileEdit / Settings
        ├─ NoticeList / NoticeDetail
        ├─ Feedback
        ├─ LikedPosts / MyComments
        ├─ SupportStatus        # 응원 현황 · 뱃지
        ├─ TermsOfService / PrivacyPolicy
        └─ PostDetail

* 서랍장 상세 화면들 (drawerItemScreens): YarnRavelrySearch, YarnForm, YarnColorway,
  YarnDetail, NeedleForm, NeedleDetail — 프로젝트 상세에서 바로 진입할 수 있도록
  Home/Posts/Projects/Drawer 스택에 공통으로 등록
```

### 2.2 라우트 상수 (`src/constants/navigation.constant.ts`)

| 라우트 키                          | 화면                 | 파일 경로                                          |
| ---------------------------------- | -------------------- | -------------------------------------------------- |
| ROOT_ROUTES.ONBOARDING             | 온보딩               | screens/Onboarding/OnboardingScreen.tsx            |
| ROOT_ROUTES.TERMS_AGREEMENT        | 약관 동의            | screens/Auth/TermsAgreementScreen.tsx              |
| ROOT_ROUTES.PROFILE                | 최초 프로필 설정     | screens/Profile/Profile.tsx                        |
| AUTH_ROUTES.LOGIN                  | 로그인               | screens/Auth/Login.tsx                             |
| HOME_ROUTES.HOME_MAIN              | 홈 피드              | screens/Home/Home.tsx                              |
| HOME_ROUTES.SEARCH                 | 검색 / 둘러보기      | screens/Search/Search.tsx                          |
| HOME_ROUTES.NOTIFICATIONS          | 알림 목록            | screens/Notifications/NotificationListScreen.tsx   |
| POST_ROUTES.POSTS_MAIN             | 내 뜨개 / 타인 프로필 | screens/Posts/PostsScreen.tsx                     |
| POST_ROUTES.POST_DETAIL            | 게시물 상세          | screens/PostDetail/PostDetailScreen.tsx            |
| POST_ROUTES.CREATE_POST_FOR_PROJECT | 게시물 작성/수정    | screens/PostCreate/PostCreateForProjectScreen.tsx  |
| PROJECTS_ROUTES.PROJECTS_MAIN      | 프로젝트 목록        | screens/Projects/ProjectsScreen.tsx                |
| PROJECTS_ROUTES.PROJECT_DETAIL     | 프로젝트 상세        | screens/ProjectDetail/ProjectDetailScreen.tsx      |
| PROJECTS_ROUTES.PROJECT_LOGS_ALL   | 뜨개 로그 전체       | screens/ProjectDetail/ProjectLogsAllScreen.tsx     |
| PROJECTS_ROUTES.PROJECT_POSTS_ALL  | 프로젝트 게시물 전체 | screens/ProjectDetail/ProjectPostsAllScreen.tsx    |
| PROJECTS_ROUTES.PDF_VIEWER         | 도안 PDF 뷰어        | screens/PdfViewer/PdfViewerScreen.tsx              |
| DRAWER_ROUTES.DRAWER_MAIN          | 서랍장 (실/바늘)     | screens/Drawer/DrawerScreen.tsx                    |
| DRAWER_ROUTES.YARN_RAVELRY_SEARCH  | Ravelry 실 검색      | screens/Drawer/YarnRavelrySearchScreen.tsx         |
| DRAWER_ROUTES.YARN_COLORWAY        | 실 컬러 선택         | screens/Drawer/YarnColorwayScreen.tsx              |
| DRAWER_ROUTES.YARN_FORM            | 실 등록/수정         | screens/Drawer/YarnFormScreen.tsx                  |
| DRAWER_ROUTES.YARN_DETAIL          | 실 상세              | screens/Drawer/YarnDetailScreen.tsx                |
| DRAWER_ROUTES.NEEDLE_FORM          | 바늘 등록/수정       | screens/Drawer/NeedleFormScreen.tsx                |
| DRAWER_ROUTES.NEEDLE_DETAIL        | 바늘 상세            | screens/Drawer/NeedleDetailScreen.tsx              |
| EXPLORE_ROUTES.*                   | 도안 탐색 (비활성)   | screens/Explore/*                                  |
| MY_PAGE_ROUTES.MY_PAGE_MAIN        | 마이페이지           | screens/MyPage/Mypage.tsx                          |
| MY_PAGE_ROUTES.PROFILE_EDIT        | 프로필 수정          | screens/Profile/Profile.tsx                        |
| MY_PAGE_ROUTES.SETTINGS            | 설정                 | screens/Settings/Settings.tsx                      |
| MY_PAGE_ROUTES.NOTICE_LIST / DETAIL | 공지사항            | screens/Notice/*                                   |
| MY_PAGE_ROUTES.FEEDBACK            | 피드백 보내기        | screens/Feedback/FeedbackScreen.tsx                |
| MY_PAGE_ROUTES.LIKED_POSTS         | 좋아요한 게시물      | screens/MyPage/LikedPostsScreen.tsx                |
| MY_PAGE_ROUTES.MY_COMMENTS         | 내 댓글              | screens/MyPage/MyCommentsScreen.tsx                |
| MY_PAGE_ROUTES.SUPPORT_STATUS      | 응원 현황 / 뱃지     | screens/MyPage/SupportStatusScreen.tsx             |
| MY_PAGE_ROUTES.TERMS_OF_SERVICE    | 서비스 이용약관      | screens/TermsOfService/TermsOfServiceScreen.tsx    |
| MY_PAGE_ROUTES.PRIVACY_POLICY      | 개인정보 처리방침    | screens/PrivacyPolicy/PrivacyPolicyScreen.tsx      |

---

## 3. 주요 사용자 플로우

### 3.1 인증 플로우

```
앱 실행
  ├─ [세션 있음] → (약관/프로필 확인) → 홈 탭
  └─ [세션 없음] → Onboarding → Login
        ├─ 카카오 / 구글 / 애플로 시작하기
        │     └─ SDK 토큰 → Supabase signInWithIdToken → users 테이블 생성/갱신
        ├─ [다른 provider로 가입된 계정] → "이미 가입된 계정" 안내 후 로그아웃
        ├─ [약관 미동의] → TermsAgreement
        ├─ [신규 유저] → Profile 설정 → 홈 탭
        └─ [기존 유저] → 홈 탭
```

**계정 정책:** 하나의 이메일에는 하나의 로그인 수단만 허용. Supabase가 같은 이메일의 identity를 한 계정으로 묶기 때문에, 최초 가입 provider(`users.provider`)와 다른 provider로 로그인하면 충돌로 처리한다. 애플 "이메일 가리기"는 다른 이메일로 인식되어 별도 계정이 생길 수 있음.

### 3.2 홈 피드 플로우

```
홈 탭 진입
  └─ 공개 게시물 피드 (PostCard + 중간중간 네이티브 광고)
        ├─ 좋아요 (하트 버스트 애니메이션) / 좋아요 수 → 좋아요한 사람 시트
        ├─ 댓글 → 댓글 바텀시트
        ├─ 게시물 클릭 → PostDetail
        ├─ 프로필 클릭 → PostsMain (타 사용자 그리드)
        ├─ 헤더 검색 → Search
        └─ 헤더 알림 → Notifications
```

### 3.3 내 뜨개 (게시물) 플로우

```
PostTab 진입
  ├─ [탭] 진행 중 / 완료 필터
  ├─ 그리드 셀 클릭 → PostDetail
  └─ 뜨개 추가하기 → CreatePostForProject
        ├─ 이미지 선택 (카메라 / 갤러리, 다중 선택·순서 변경)
        ├─ 내용 입력
        ├─ 프로젝트 선택 (예정 상태 프로젝트는 선택 불가)
        │     └─ "새 프로젝트 추가" → ProjectDetail (create 모드) → 저장 후 자동 선택
        └─ 저장 → 그리드로 복귀
```

### 3.4 프로젝트 플로우

```
프로젝트 탭 → ProjectsMain
  ├─ [탭] 예정 / 진행 중 / 완료 / 뜨개함(저장한 프로젝트)
  ├─ 관리 모드 → 다중 선택 / 모두선택 → 일괄 삭제
  ├─ 프로젝트 카드 → ProjectDetail (view 모드)
  │     ├─ 수정 → edit 모드 (제목, 설명, 상태, 기간, 뜨개 정보, 공개 설정 등)
  │     ├─ ⋯ 메뉴 → 복사하기 / 삭제하기
  │     ├─ 뜨개 로그 추가 → 더보기 → ProjectLogsAll
  │     ├─ 게시물 추가 → CreatePostForProject / 더보기 → ProjectPostsAll
  │     └─ 연결된 실·바늘 → YarnDetail / NeedleDetail
  └─ 새 프로젝트 → ProjectDetail (create 모드) → 저장 → view 모드
```

### 3.5 서랍장 플로우 (DRAWER_TAB_ENABLED)

```
서랍장 탭 → DrawerMain
  ├─ [실] 탭
  │     ├─ 서랍장 내 검색
  │     ├─ 실 추가 → Ravelry에서 가져오기(YarnRavelrySearch → YarnColorway → YarnForm)
  │     │          또는 직접 입력(YarnForm)
  │     └─ 실 카드 → YarnDetail (실 정보, 구매 정보, 메모, 사용량/남은 양, 연결된 프로젝트)
  └─ [바늘] 탭
        ├─ 서랍장 내 검색
        ├─ 바늘 추가 → NeedleForm
        └─ 바늘 카드 → NeedleDetail (호수, 케이블 길이, 구매 정보, 메모, 연결된 프로젝트)

프로젝트 상세 > 뜨개 정보 > + 실/바늘 추가하기
  ├─ 서랍에서 고르기 → 선택 시트 (Ravelry에서 가져오기 / 새 실 직접 등록 / 새 바늘 등록 포함)
  └─ 직접 입력하기 → 텍스트 입력 (yarn_info / needle_info)
```

### 3.6 검색 / 둘러보기 플로우

```
홈 헤더 검색 → Search
  ├─ [검색 전]
  │     ├─ 지금 많이 뜨고있어요 (트렌딩 키워드)
  │     ├─ 최근 뜨개함 저장 (가로 스크롤 카드)
  │     └─ 둘러보기 (공개 게시물 3열 썸네일 그리드, 최신순 무한 스크롤) → PostDetail
  ├─ [검색어 입력] → search_posts 결과 PostCard 목록
  └─ X → 검색 초기화
```

### 3.7 게시물 상세 플로우

```
PostDetail 진입 (postId)
  ├─ 이미지 슬라이더
  ├─ 작성자 프로필 → PostsMain
  ├─ 좋아요 / 좋아요한 사람 / 댓글 (인라인 목록 + 입력)
  ├─ 프로젝트 정보 바로가기 → ProjectDetail, 뜨개함 담기
  ├─ [내 게시물] 수정하기 / 삭제하기
  └─ [타인 게시물] 신고하기 / 작성자 차단
```

### 3.8 알림 플로우

```
푸시 수신 (FCM)
  ├─ 좋아요 / 댓글 → PostDetail (Home 탭)
  ├─ 뜨개함에 저장한 프로젝트의 새 게시물 → PostDetail
  └─ 공지사항 → NoticeDetail (MyPage 탭, 뒤로가기 시 MyPageMain)
앱 내 알림 목록 (Notifications) → 동일하게 이동, 읽음 처리
```

---

## 4. 핵심 기능 목록

### 인증 / 계정

- 카카오 · 구글 · 애플 로그인 (이메일당 1개 provider)
- 온보딩, 약관 동의, 최초 프로필 설정 (닉네임, 프로필 이미지)
- 세션 자동 유지 (AsyncStorage), 회원탈퇴
- 강제/권장 업데이트 안내 (app_version_config)

### 피드 (홈)

- 공개 게시물 피드, Pull-to-refresh, 무한 스크롤
- 네이티브 광고 삽입
- 좋아요 · 댓글 · 좋아요한 사람 보기

### 검색 / 둘러보기

- 프로젝트 제목 · 작성자 닉네임 검색
- 트렌딩 키워드, 최근 뜨개함 저장 프로젝트
- 둘러보기 3열 썸네일 그리드 (다중 이미지 표시, 차단 유저 제외)

### 내 뜨개 (게시물)

- 3열 그리드, 진행 중 / 완료 필터
- 다중 이미지(layers), 비공개(lock) 아이콘
- 타인 페이지: 공개 게시물만 노출, 차단하기

### 게시물 작성/수정

- 이미지 다중 선택 · 순서 변경 · 삭제
- 프로젝트 연결 (예정 상태 제외) 또는 새 프로젝트 생성

### 프로젝트 관리

- 상태: 예정 / 진행 중 / 완료 (시작일 · 종료일)
- 대표 이미지 (갤러리 / 카메라 / 게시물에서 선택 / 초기화)
- 뜨개 정보: 실, 바늘, 게이지, 도안(텍스트 + PDF 첨부)
- 공개 설정: 게시물 공개, 좋아요 허용, 댓글 허용
- 뜨개 로그, 연결된 게시물
- 복사하기, 삭제하기, 목록에서 다중 삭제
- 뜨개함: 타인의 공개 프로젝트 저장

### 서랍장 (실 / 바늘)

- 실: Ravelry 검색으로 가져오기 또는 직접 등록, 컬러 · 로트 · 합수 · 성분 · 권장 게이지/바늘 · 수량 · 구매 정보 · 메모
- 바늘: 대바늘/코바늘, 종류(줄바늘·조립식·장갑바늘·막대바늘·코바늘·아후강), 단품/세트, 호수, 케이블 길이
- 프로젝트 연결 · 해제, 실 사용량(g, 볼 입력 시 g으로 환산) · 용도 태그
- 실 상세에서 사용량 / 남은 양 확인

### 커뮤니티 / 안전

- 좋아요, 댓글 · 답글 · 수정 · 삭제
- 게시물 / 댓글 신고 (신고 누적 시 자동 숨김), 유저 차단 (양방향 비노출)
- 댓글 작성 속도 제한, 비공개 게시물 댓글 제한

### 알림

- 푸시 + 앱 내 알림 목록: 좋아요, 댓글, 저장한 프로젝트의 새 게시물, 공지
- 알림 설정: 전체 / 좋아요 / 댓글

### 마이페이지

- 프로필 수정, 내 활동(좋아요 · 댓글)
- 뜨지 응원하기 (인앱 결제) · 응원 뱃지(1~3단계) 보여주기 설정
- 공지사항, 피드백 보내기, 앱 리뷰 작성하기
- 설정(알림, 앱 버전, 약관, 개인정보 처리방침, 회원탈퇴), 로그아웃

---

## 5. 화면별 기능 상세

### 5.1 Onboarding / Login / TermsAgreement

| 요소              | 설명                                                    |
| ----------------- | ------------------------------------------------------- |
| 온보딩 슬라이드   | 서비스 소개 후 "뜨지 시작하기"                          |
| 카카오로 시작하기 | 카카오 SDK → signInWithIdToken('kakao')                 |
| 구글로 시작하기   | 구글 SDK → signInWithIdToken('google'), 매번 계정 선택  |
| 애플로 시작하기   | 애플 인증 → signInWithIdToken('apple')                  |
| provider 충돌     | "이미 가입된 계정" 알림 후 로그아웃                     |
| 약관 동의         | 계정 기준으로 판단 (재설치해도 다시 묻지 않음)          |

---

### 5.2 Home

| 요소            | 설명                                         |
| --------------- | -------------------------------------------- |
| 헤더            | 로고, 검색, 알림(읽지 않은 알림 표시)        |
| PostCard 목록   | 공개 프로젝트의 게시물 (최신순), 광고 삽입   |
| 좋아요 / 댓글   | 카드에서 바로 처리, 댓글은 바텀시트          |
| Pull-to-refresh | 피드 새로고침, 홈 탭 재탭 시 상단 이동       |

---

### 5.3 Search

| 요소              | 설명                                                    |
| ----------------- | ------------------------------------------------------- |
| 검색 인풋         | "프로젝트 제목 또는 작성자 검색"                         |
| 트렌딩 키워드     | 지금 많이 뜨고있어요 (compute-trending-keywords)        |
| 최근 뜨개함 저장  | 가로 스크롤 카드 (썸네일, 제목, 작성자)                 |
| 둘러보기          | 3열 썸네일 그리드, 30개씩 페이지네이션, 탭 → PostDetail |
| 검색 결과         | PostCard 목록, 빈 상태 안내                             |

---

### 5.4 Posts — 내 뜨개 / 타인 프로필

| 요소               | 설명                                   |
| ------------------ | -------------------------------------- |
| UserProfileCard    | 프로필 이미지, 닉네임, 바이오, 뱃지    |
| 탭                 | 진행 중 / 완료                         |
| 3열 그리드         | 썸네일 + layers / lock 아이콘          |
| 뜨개 추가하기      | 내 페이지에서만 노출                   |
| 차단하기           | 타인 페이지 메뉴                       |

---

### 5.5 Projects

| 요소           | 설명                                                    |
| -------------- | ------------------------------------------------------- |
| 탭             | 예정 / 진행 중 / 완료 / 뜨개함                          |
| 프로젝트 카드  | 대표 이미지, 제목, 기간, 상태 · 공개 여부               |
| 관리 모드      | 다중 선택, 모두선택, 일괄 삭제                          |
| 새 프로젝트    | ProjectDetail create 모드                               |
| 뜨개함         | 저장한 타인 프로젝트 (비공개 전환 시 "비공개된 프로젝트") |

---

### 5.6 ProjectDetail

**모드 구분**

| 모드   | 진입 조건                 | 헤더 버튼          |
| ------ | ------------------------- | ------------------ |
| create | mode: 'create'            | 저장               |
| view   | projectId 있음            | 수정 / ⋯ (복사, 삭제) |
| edit   | view에서 수정             | 저장 / 취소        |

**기본 정보**

| 필드        | DB 컬럼                   | 비고                                  |
| ----------- | ------------------------- | ------------------------------------- |
| 대표 이미지 | thumbnail_url             | 갤러리 / 카메라 / 게시물에서 선택     |
| 제목        | title                     | 필수                                  |
| 설명        | content                   |                                       |
| 상태        | status                    | planned / in_progress / completed     |
| 기간        | started_at, completed_at  | 완료 전환 시 종료일 자동 입력         |

**뜨개 정보**

| 항목 | 저장 위치                                   | UI                                                          |
| ---- | ------------------------------------------- | ----------------------------------------------------------- |
| 실   | user_yarn_projects (+ yarn_info 직접 입력)  | "+ 실 추가하기" → 서랍에서 고르기 / 직접 입력하기. 썸네일, 사용량(g)·용도, ✕ 연결 해제 |
| 바늘 | user_needle_projects (+ needle_info)        | "+ 바늘 추가하기" → 서랍에서 고르기 / 직접 입력하기, ✕ 연결 해제 |
| 게이지 | project_gauges                            | 코수·단수/10cm, 바늘, 무늬. 바텀시트 입력, 목록 ✕ 삭제      |
| 도안 | pattern_info, pattern_url                   | 텍스트(URL 자동 링크) + PDF 첨부 1개, PDF 삭제 확인         |

서랍장 플래그가 꺼져 있으면 실/바늘은 텍스트 직접 입력만 제공.

**공개 설정**

| 항목                 | DB 컬럼          |
| -------------------- | ---------------- |
| 게시물 공개          | visibility       |
| 좋아요 허용          | likes_enabled    |
| 댓글 허용            | comments_enabled |

**뜨개 로그 / 게시물**

- 로그 추가 · 삭제, 더보기 → ProjectLogsAll
- 연결된 게시물 슬라이더, 더보기 → ProjectPostsAll
- 예정 상태에서는 로그 · 게시물 추가 불가

**타인 프로젝트**

- 뜨개함 담기 / 보관 중
- 연결된 실 · 바늘은 정보 시트로 표시 (사용량 g)

---

### 5.7 Drawer — 서랍장

| 화면              | 주요 내용                                                         |
| ----------------- | ----------------------------------------------------------------- |
| DrawerMain        | 실 / 바늘 탭, 서랍장 내 검색, 실 추가 / 바늘 추가                 |
| YarnRavelrySearch | Ravelry 실 검색 (ravelry-yarn-search)                             |
| YarnColorway      | 선택한 실의 컬러 선택 (ravelry-yarn-detail)                       |
| YarnForm          | 실 등록/수정 (이름 필수, Ravelry 값 자동 채움 후 수정 가능)       |
| YarnDetail        | 실 정보, 구매 정보, 메모, 사용량 / 남은 양, 연결된 프로젝트, 수정·삭제 |
| NeedleForm        | 바늘 등록/수정 (종류, 단품/세트, 호수, 케이블 길이 등)            |
| NeedleDetail      | 호수, 케이블 길이, 구매 정보, 메모, 연결된 프로젝트, 수정·삭제    |

---

### 5.8 PostCreateForProject

| 요소             | 설명                                         |
| ---------------- | -------------------------------------------- |
| 이미지           | 카메라 / 갤러리, 다중 선택, 순서 변경, 삭제  |
| 텍스트 입력      | 게시물 내용                                  |
| 프로젝트 선택    | 내 프로젝트 피커 (예정 상태 선택 불가)       |
| 새 프로젝트 추가 | ProjectDetail create 모드 → 복귀 시 자동 선택 |

---

### 5.9 PostDetail

| 요소          | 설명                                            |
| ------------- | ----------------------------------------------- |
| 이미지 슬라이더 | 가로 스크롤, 카운터                           |
| 작성자        | 프로필 이미지 · 뱃지 → 작성자 페이지            |
| 좋아요        | 토글 + 버스트 애니메이션, 좋아요한 사람 시트    |
| 댓글          | 인라인 목록, 답글, 수정/삭제, 신고, 차단        |
| 프로젝트      | 바로가기, 뜨개함 담기                           |
| 메뉴          | 내 게시물: 수정 / 삭제, 타인: 신고 / 차단       |

---

### 5.10 Notifications / Notice

| 화면           | 설명                                                  |
| -------------- | ----------------------------------------------------- |
| Notifications  | 좋아요 · 댓글 · 새 게시물 · 공지 알림 목록, 읽음 처리 |
| NoticeList     | 공지사항 목록                                         |
| NoticeDetail   | 공지 상세 (알림으로 진입해도 MyPageMain으로 복귀 가능) |

---

### 5.11 MyPage / Settings

| 메뉴              | 설명                                       |
| ----------------- | ------------------------------------------ |
| 프로필 수정       | 닉네임, 프로필 이미지, 바이오              |
| 내 활동           | 좋아요한 게시물, 내 댓글                   |
| 뜨지 응원         | 응원하기(인앱 결제), 뱃지 보여주기         |
| 고객센터          | 공지사항, 피드백 보내기, 앱 리뷰 작성하기  |
| 연결된 소셜 계정  | provider, 연결된 이메일 표시               |
| 설정              | 알림(전체/좋아요/댓글), 앱 버전, 약관, 개인정보 처리방침, 회원탈퇴 |
| 로그아웃          | 세션 종료                                  |

---

## 6. 데이터 모델

### 6.1 주요 테이블

```
users
  id, email, nickname, profile_image, bio, provider
  notifications_enabled, like_notifications_enabled, comment_notifications_enabled
  supporter_level (1~3, 서버만 변경), supporter_count, show_supporter_badge

projects
  id, user_id → users.id
  title, content, thumbnail_url
  status ('planned' | 'in_progress' | 'completed'), is_completed (status에서 파생)
  started_at, completed_at
  yarn_info, needle_info, pattern_info, pattern_url (PDF)
  visibility ('public' | 'private'), likes_enabled, comments_enabled
  created_at, updated_at

posts           id, user_id, project_id, content, is_hidden, published_at, created_at
post_images     id, post_id, image_url, display_order
knitting_logs   id, project_id, content, created_at
project_gauges  id, project_id, stitches, rows, needle_mm, pattern

likes           id, post_id, user_id
comments        id, post_id, user_id, parent_comment_id, content, is_hidden, is_edited
saved_projects  user_id, project_id (뜨개함)

user_yarns            실 (이름, 브랜드, 컬러, 로트, 합수, 성분, 게이지, 권장 바늘,
                      볼 수, 볼당 g/m, 구매처·일·가격, 메모, 이미지)
user_yarn_projects    yarn_id, project_id, used_grams, purpose_tags
user_needles          바늘 (category, needle_type, is_set, name, brand, sizes_mm[],
                      cable_lengths_cm[], 구매 정보, 메모)
user_needle_projects  needle_id, project_id

notifications, device_tokens, notices
blocks, reports
supporter_purchases, support_modal_logs
app_opens (일별 접속, app_version), app_version_config, app_ads_config
trending_keywords, trending_keywords_pending, most_saved_projects
```

### 6.2 주요 RPC / 트리거

| 이름                          | 역할                                         |
| ----------------------------- | -------------------------------------------- |
| search_posts                  | 프로젝트 제목 · 닉네임 검색                  |
| get_project_drawer_items      | 프로젝트에 연결된 실 · 바늘 조회             |
| get_most_saved_projects       | 많이 저장된 프로젝트                         |
| get_weekly_top_posters        | 주간 활동 유저 (현재 화면 비노출)            |
| sync_project_status_fields    | status ↔ is_completed 동기화, 완료일 자동 입력 |
| notify_post_owner_of_like 등  | 좋아요 · 댓글 · 새 게시물 · 공지 알림 생성   |
| check_comment_rate_limit 등   | 댓글 속도 제한, 차단 관계 좋아요/댓글 차단   |
| auto_hide_reported_*          | 신고 누적 시 게시물 · 댓글 자동 숨김         |
| refresh_supporter_level       | 결제 / 환불 시 응원 레벨 갱신                |

### 6.3 Edge Functions

| 함수                                      | 역할                         |
| ----------------------------------------- | ---------------------------- |
| ravelry-yarn-search, ravelry-yarn-detail  | 서랍장 실 검색 · 상세        |
| ravelry-search, ravelry-pattern-*         | 도안 탐색 (비활성 탭)        |
| send-push-fcm                             | 푸시 발송                    |
| send-report-email, send-block-email, send-feedback-email | 운영 메일 발송 |
| verify-supporter-purchase, apple-server-notifications, google-voided-purchases-sync | 인앱 결제 검증 · 환불 동기화 |
| compute-trending-keywords                 | 트렌딩 키워드 집계           |
| apple-auth, cleanup-conflict-user         | 인증 보조                    |

### 6.4 공개 / 비공개 처리 규칙

| 상황              | 처리 방식                                           |
| ----------------- | --------------------------------------------------- |
| 홈 피드 · 둘러보기 | projects!inner + visibility = 'public', 차단 유저 제외 |
| 검색              | 공개 게시물만                                       |
| 타인 PostsScreen  | 공개 게시물만                                       |
| 본인 페이지       | 공개 / 비공개 모두                                  |
| 비공개 게시물     | 좋아요 · 댓글 작성 불가 (기존 댓글은 본인에게 표시) |
| 차단              | 양방향으로 서로의 게시물 · 댓글 비노출              |

---

## 7. 주요 기술 패턴

### 바텀시트

- `ActionSheetModal`: 공용 바텀시트 (액션 목록 / 커스텀 children)
- `KeyboardSheet`: 입력칸이 있는 바텀시트. 키보드 높이만큼 하단 여백을 줘서 입력칸 · 버튼을 키보드 위로 올림
- `InSheetActionSheet`: 바텀시트 안에서 뜨는 보조 메뉴 (iOS 중첩 Modal 문제 회피)
- 키보드가 열린 화면에서는 `keyboardShouldPersistTaps="handled"`로 버튼이 한 번에 눌리도록 처리

### 프로젝트 상세 인라인 수정

- useRef로 헤더 버튼의 stale closure 방지, useLayoutEffect로 모드별 헤더 교체
- create 완료 후 navigation.replace로 view 모드 전환

### 알림 딥링크

- 앱 실행 전 수신한 알림은 NavigationContainer onReady 시점에 처리
- 다른 탭의 스택으로 이동할 때 `initial: false`로 탭의 첫 화면을 스택에 함께 쌓아 뒤로가기 보장

### 화면 복귀 시 데이터 새로고침

- useFocusEffect + useCallback으로 포커스 시 재조회
- DeviceEventEmitter로 화면 간 이벤트 전달 (차단, 삭제, 홈 탭 재탭 등)

### 이미지 렌더링

- FastImage 사용, 그리드 · 카드 썸네일은 고정 px 크기 지정 (Emotion의 % 크기는 렌더링 안 되는 경우가 있음)

### URL 인라인 렌더링 (도안 필드)

```typescript
const URL_REGEX = /https?:\/\/[^\s]+/g;
// URL 세그먼트 → Linking.openURL, 텍스트 세그먼트 → InfoValue
```

### 분석

- Mixpanel: 화면 진입(trackScreenView) 및 주요 이벤트(좋아요, 댓글, 신고, 로그인 등) 추적
