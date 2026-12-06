# 휴대폰에서 배포

GitHub Pages를 사용할 새 공개 저장소 이름은 `the-24th-room`입니다. 저장소를 만들 때 README, .gitignore, 라이선스 초기화는 건너뛰면 ZIP의 기존 파일을 그대로 올릴 수 있습니다.

## 첫 업로드

Android의 Termux에서 작업할 수 있습니다. ZIP을 다운로드 폴더에 저장한 후 Termux에 파일 접근 권한을 한 번 허용합니다.

```sh
pkg update
pkg install git gh nodejs-lts unzip
termux-setup-storage
```

빈 작업 디렉터리에 압축을 풉니다. 다운로드 시 파일 이름이 바뀌면 첫 명령의 파일 이름을 맞춥니다.

```sh
mkdir -p ~/room-release
cd ~/room-release
unzip ~/storage/downloads/the-24th-room.zip
cd the-24th-room
node scripts/build.mjs
node --test scripts/checks.test.mjs
```

다음 명령으로 GitHub 계정을 연결한 후 소스를 올립니다. `YOUR-USERNAME`과 Git 커밋 정보는 본인 값으로 바꿉니다. 브라우저에 뜨는 GitHub 인증 절차를 완료한 뒤 Termux로 돌아옵니다.

```sh
git init -b main
git config user.name "Your name"
git config user.email "Your Git commit email"
gh auth login --hostname github.com --git-protocol https --scopes workflow --web
gh auth setup-git
git remote add origin https://github.com/YOUR-USERNAME/the-24th-room.git
git add .
git commit -m "Add THE 24TH ROOM exhibition"
git push -u origin main
```

Git은 소스와 `.github/workflows/pages.yml`을 추적합니다. `dist/`는 Actions에서 새로 만듭니다. GitHub 웹의 파일 업로드를 사용할 때는 먼저 압축을 풀고 파일과 경로를 유지해서 올립니다.

## Pages 활성화

1. GitHub에서 저장소를 연 뒤 **Settings → Pages**로 이동합니다. 메뉴가 보이지 않으면 브라우저의 데스크톱 사이트 보기를 켭니다.
2. **Build and deployment → Source → GitHub Actions**를 선택합니다.
3. **Actions → Deploy THE 24TH ROOM → Run workflow**에서 `main`을 실행합니다. 초기 푸시가 Pages 설정을 앞섰다면 이 단계로 첫 배포를 실행할 수 있습니다.
4. 빌드와 배포가 성공하면 GitHub가 제시하는 URL을 휴대폰에서 엽니다. 기본 프로젝트 URL의 형태는 `https://YOUR-USERNAME.github.io/the-24th-room/`입니다.
5. 입구, `#/s21` 직접 접속과 새로고침, 티켓 PNG 저장을 확인합니다. 다음 변경부터 `main` 푸시가 자동 배포합니다.

워크플로는 GitHub가 알려 주는 하위 경로를 사용해 404의 복구 위치를 정합니다. 루트와 저장소 하위 경로의 리소스 주소는 상대 경로로 해석합니다. 방을 직접 공유할 때는 `#/s21` 또는 `room/s21/` 형식을 사용할 수 있습니다.

## 커스텀 도메인과 갱신

Pages 설정의 Custom domain에 사용할 도메인을 설정하고 GitHub가 안내하는 DNS 레코드를 적용합니다. Pages에서 도메인 연결이 확인되면 Enforce HTTPS를 켭니다. 같은 도메인에서 루트 경로와 프로젝트 하위 경로 중 Pages가 표시하는 주소를 기준으로 링크를 만듭니다.

프로젝트를 도메인 루트에 직접 배포할 때는 프로젝트 폴더에서 `npm run build`를 실행합니다. Pages 워크플로는 배포 설정에 맞는 경로를 자동으로 사용합니다. 현재 ZIP 방식의 저장소에 업데이트만 적용하려면 [자료 교체 가이드](ANDLESS-UPDATE-KO.md)를 참고합니다.

배포에서 파일 내용이 바뀔 때마다 파일 경로의 해시가 바뀝니다. 네트워크 연결 상태에서 한 번 새로고침하면 새 문서를 받을 수 있습니다. 오래 열린 탭은 이전 파일을 계속 이용할 수 있어, 다른 방이 열리지 않으면 방의 다시 불러오기 버튼으로 새 버전을 읽습니다.

[GitHub Pages 사용자 지정 워크플로](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)  
[GitHub Pages 도메인 설정](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)
