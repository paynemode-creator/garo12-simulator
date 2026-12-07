# GARO12 Simulator v2.2 — Real footage YouTube source registration

## 무엇이 바뀌었나요?

- 결과에 맞는 12개 연출 슬롯에 **공개 YouTube 영상(구간)** 을 연결했습니다.
- 영상 출처는 산세이 채널 공식 영상 / Pachibee 페이지에 삽입된 YouTube / ニコナナ 실기 소개 영상입니다.
- **저작권 영상 파일은 다운로드·추출·재업로드하지 않았습니다.** YouTube의 공식 iframe Player API가 재생을 담당합니다.
- 이미 직접 등록한 브라우저 MP4 및 URL, GitHub 직접 영상 매핑은 **공개 YouTube 링크보다 우선**합니다.
- 인터넷이나 공개 영상 재생이 불가능하면 기존 내장 영상 및 이미지 컷신을 사용합니다.
- 자동 재생이 차단되면 YouTube 재생 버튼을 직접 눌러야 합니다. 최초 재생은 음소거이며 화면 오른쪽 **소리 켜기**를 클릭해 들을 수 있습니다.
- YouTube 구간은 장면 카테고리에 연결된 **참고용 발췌 영상**이며, 기기 결과를 직접 생성하거나 재계산하지 않습니다.
- **미당첨 회전에 당첨 확정 리치 영상을 재생하지 않으며**, 패배 시 성공 결과가 포함된 일부 배틀 영상의 연결을 사용하지 않습니다.
- 게임 속 통상 회전에서 영상이 길면 `SKIP`을 누르세요. 최종 당첨 결과, 구슬 수, 기록은 변하지 않습니다.

## 영상 연결 목록 (12 슬롯)

| 슬롯 | 영상 제목/구간 | 출처 |
|---|---|---|
| reach_story | 牙狼連続予告, 0:12-0:35 | ニコナナ https://www.youtube.com/watch?v=Udwb4NLR7LM |
| reach_flash | C.F.O.G. 예고, 0:47-0:58 | ニコナナ https://www.youtube.com/watch?v=Udwb4NLR7LM |
| reach_garosp | 牙狼SP리치 발췌 (도안 당첨에만 온라인 영상 사용) | https://www.pachibee.jp/movies/index/18555 / YouTube R8fdCbHz5u0 |
| reach_amamiya | 雨宮SP 鵺 발췌 (도안 당첨에만 온라인 영상 사용) | https://www.pachibee.jp/movies/index/18556 / YouTube 9KdZfVrDasA |
| bigwin | BATTLE BONUS 10R, 3:52-4:06 | ニコナナ https://www.youtube.com/watch?v=Udwb4NLR7LM |
| first_battle | 初当り/極限7500 소개 앞부분 25초 (성공 때만 온라인 영상 사용) | https://www.pachibee.jp/movies/index/18557 / YouTube TUssmj7XAW4 |
| extreme_mode | 牙狼剣告知 26초 발췌 (성공 때만 온라인 영상 사용) | 산세이 https://www.youtube.com/watch?v=fp7ZtFvAm2E |
| battle_success | 7500 획득 연출 27초 발췌 | 산세이 https://www.youtube.com/watch?v=Mxp71KdkV6s |
| lt_ready_modern | 모던 LT, 8:02-8:22 | ニコナナ https://www.youtube.com/watch?v=Udwb4NLR7LM |
| lt_ready_classic | 클래식 LT, 9:31-9:51 | ニコナナ https://www.youtube.com/watch?v=Udwb4NLR7LM |
| lt_ready_vfog | V.F.O.G. LT, 11:06-11:24 | ニコナナ https://www.youtube.com/watch?v=Udwb4NLR7LM |
| lt_7500 | 7500 획득 27초 발췌 | 산세이 https://www.youtube.com/watch?v=Mxp71KdkV6s |

**온라인 영상 미확보**: `preview_hold`, `preview_knight`, `reach_2d`, `reach_song`, `reach_drive`, `reach_sword`, `reach_full`, `charge`, `extreme_shindai`, `battle_fail`, `lt_1500`, `lt_end`. 기존 애니메이션 또는 이미지로 표시됩니다.

## GitHub 업로드

`GARO12_v2_2_GitHub_2files.zip`을 풀어서 **`index.html`과 `app.js`만 저장소 최상위**의 기존 파일과 교체하세요. GitHub Pages 배포 후 `?v=22`로 방문하세요. `styles.css`나 다른 영상 파일을 추가할 필요는 없습니다.

## 현재 검증 범위 및 주의

- 문서 페이지에서 유튜브 영상과 일부 구간 타임코드를 확인했습니다.
- 브라우저에서 **모의 YouTube API**를 이용해 각 슬롯의 ID/시작시간 배정, 미리보기·SKIP, 결과 보존과 PC/모바일 UI를 검증했습니다.
- **실제 YouTube 임베드의 재생 가능 여부는 이용자 지역·영상 소유자의 임베드 설정·네트워크·광고 및 브라우저 자동재생 정책**에 달려 있으므로 전부 현장 검증했다고 주장하지 않습니다.
- 공개 게시물이 무조건 저작권 자유인 것은 아닙니다. YouTube 원본 임베드와 출처 링크로만 연결합니다.
