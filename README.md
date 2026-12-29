# 쿵쾅 공룡 변신

카메라 앞에서 쿵쾅쿵쾅 걸으면 3D 공룡으로 변신하는 가족 놀이. 최대 4명까지 함께 할 수 있습니다.
두 번째 놀이 "치카치카 이 닦기"에서는 셀프 카메라 속 얼굴이 공룡이 되고, 칫솔질을 따라 이빨이 구역별로 깨끗해집니다.
빌드 없이 정적 파일만으로 동작합니다. 카메라는 HTTPS 주소에서만 켜집니다.

- GitHub Pages: Settings > Pages > Deploy from a branch > main / (root)
- Vercel: 저장소를 가져와 그대로 배포

카메라 영상은 기기 안에서만 처리되고 저장하거나 전송하지 않습니다.

- `vision/`: Google MediaPipe Tasks Vision 0.10.14와 공식 모델(Pose Landmarker lite, Face Landmarker, Hand Landmarker, EfficientDet-Lite0), Apache-2.0
- `lib/three.min.js`: Three.js r149, MIT
- `lib/dino3d.js`: 공룡, 먹이, 숲을 만드는 코드
