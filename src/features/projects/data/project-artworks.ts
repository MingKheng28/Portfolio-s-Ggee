export type ProjectArtworkItem = {
  src: string;
  alt: string;
  title: string;
  subtitle: string;
};

export type ProjectArtworkGroup = {
  id: string;
  title: string;
  description: string;
  cover: ProjectArtworkItem;
  items: ProjectArtworkItem[];
};

const studio: ProjectArtworkItem[] = [
  { src: "/images/projects/studio/studio-01.jpg", alt: "Người nằm dưới trời xanh, giơ hình mặt trời màu vàng.", title: "Ngày nắng", subtitle: "Hình ảnh studio" },
  { src: "/images/projects/studio/studio-02.jpg", alt: "Người đứng giữa không gian xanh với những khối hình nhiều màu.", title: "Sắc màu", subtitle: "Hình ảnh studio" },
  { src: "/images/projects/studio/studio-03.jpg", alt: "Nhân vật trong không gian tối với ánh sáng và những cánh bướm.", title: "Ánh sáng nhỏ", subtitle: "Visual concept" },
  { src: "/images/projects/studio/studio-04.jpg", alt: "Người mẫu đứng trên mặt nước xanh dưới bầu trời nhiều mây.", title: "Ngoài khơi", subtitle: "Fashion editorial" },
  { src: "/images/projects/studio/studio-05.jpg", alt: "Người ngồi trên ngọn đồi xanh nhỏ giữa nền trời xanh.", title: "Lơ lửng", subtitle: "Hình ảnh studio" },
  { src: "/images/projects/studio/studio-06.jpg", alt: "Nhân vật đứng giữa những chú thiên nga trắng trên nền trời xanh.", title: "Nhẹ tênh", subtitle: "Visual concept" },
  { src: "/images/projects/studio/studio-07.jpg", alt: "Nhân vật nhìn về một quả cầu phát sáng.", title: "Thế giới trong tay", subtitle: "Visual concept" },
  { src: "/images/projects/studio/studio-08.jpg", alt: "Người cầm quả cầu màu cam phát sáng trong không gian tối.", title: "Ánh lửa", subtitle: "Hình ảnh studio" },
  { src: "/images/projects/studio/studio-09.jpg", alt: "Chân dung người phụ nữ giữa những bông hoa màu cam.", title: "Mùa hoa", subtitle: "Editorial portrait" },
  { src: "/images/projects/studio/studio-10.jpg", alt: "Chân dung nghệ thuật với chiếc mũ rộng vành.", title: "Chân dung", subtitle: "Editorial portrait" },
  { src: "/images/projects/studio/studio-11.jpg", alt: "Chân dung nghệ thuật bên hình ảnh thiên nga trắng.", title: "Thiên nga", subtitle: "Editorial portrait" },
  { src: "/images/projects/studio/studio-12.jpg", alt: "Nhân vật phiêu lưu trên khung cảnh mây và núi.", title: "Phiêu lưu", subtitle: "Visual concept" },
  { src: "/images/projects/studio/studio-13.jpg", alt: "Nhóm nhân vật giữa khu vườn đầy hoa.", title: "Khu vườn", subtitle: "Hình ảnh studio" },
  { src: "/images/projects/studio/studio-14.jpg", alt: "Người đàn ông trong trang phục vàng giữa nền xanh và hoa.", title: "Không gian riêng", subtitle: "Editorial portrait" }
];

const arts: ProjectArtworkItem[] = [
  { src: "/images/projects/arts/arts-01.jpg", alt: "Cánh đồng xanh với một nhân vật nhỏ giữa cỏ.", title: "Cánh đồng", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-02.jpg", alt: "Lối mòn nhỏ đi xuyên qua khu rừng xanh thẫm.", title: "Lối vào rừng", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-03.jpg", alt: "Những ngọn đồi xanh gặp mặt biển xanh lam.", title: "Miền biển", subtitle: "Tranh phong cảnh" },
  { src: "/images/projects/arts/arts-04.jpg", alt: "Những bông hoa xanh phủ kín khung tranh.", title: "Mùa hoa", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-05.jpg", alt: "Chú cừu trắng nhỏ đứng giữa đồng cỏ.", title: "Bạn nhỏ", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-06.jpg", alt: "Phong cảnh xanh với những cụm cây nhỏ bên mặt nước.", title: "Qua tán lá", subtitle: "Tranh phong cảnh" },
  { src: "/images/projects/arts/arts-07.jpg", alt: "Nhân vật nhỏ giữa khu vườn đầy hoa màu hồng.", title: "Vườn hoa", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-08.jpg", alt: "Nhân vật nhỏ giữa những cụm hoa đỏ và lá xanh.", title: "Chớm xuân", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-09.jpg", alt: "Chiếc thuyền nhỏ trên hồ nước giữa những tán lá xanh.", title: "Mặt hồ", subtitle: "Tranh phong cảnh" },
  { src: "/images/projects/arts/arts-10.jpg", alt: "Chú ếch xanh trên những chiếc lá lớn.", title: "Bạn ếch", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-11.jpg", alt: "Nhân vật nhỏ bên những lát dưa hấu đỏ.", title: "Ngày hè", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-12.jpg", alt: "Nhân vật giữa khu vườn với những chiếc lá vàng xanh.", title: "Nắng vàng", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-13.jpg", alt: "Con đường giữa hàng cây mùa thu màu cam đỏ.", title: "Rừng thu", subtitle: "Tranh phong cảnh" },
  { src: "/images/projects/arts/arts-14.jpg", alt: "Chú gấu nhỏ giữa khung cảnh rừng mùa thu.", title: "Người bạn rừng", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-15.jpg", alt: "Những đóa sen hồng bên mặt hồ xanh.", title: "Mùa sen", subtitle: "Tranh minh họa" },
  { src: "/images/projects/arts/arts-16.jpg", alt: "Bầu trời đêm đầy sao trên cánh đồng hoa.", title: "Đêm sao", subtitle: "Tranh minh họa" }
];

const boardgame: ProjectArtworkItem[] = [
  { src: "/images/projects/boardgame/boardgame-01.jpg", alt: "Hộp và bàn chơi Scooby-Doo phiên bản cổ điển.", title: "Scooby-Doo", subtitle: "Board game" },
  { src: "/images/projects/boardgame/boardgame-02.jpg", alt: "Bản đồ hành trình cho trò chơi board game về sức khỏe.", title: "The Wellness Game", subtitle: "Game concept" },
  { src: "/images/projects/boardgame/boardgame-03.jpg", alt: "Thiết kế bàn chơi Ludo cùng các quân cờ nhiều màu.", title: "Ludo — thiết kế", subtitle: "Board game" },
  { src: "/images/projects/boardgame/boardgame-04.jpg", alt: "Một nhóm người cùng chơi Ludo trên bàn.", title: "Một ván Ludo", subtitle: "Trải nghiệm chơi" },
  { src: "/images/projects/boardgame/boardgame-05.jpg", alt: "Bàn chơi và hộp trò chơi RUNAM Tết.", title: "RUNAM Tết", subtitle: "Board game" },
  { src: "/images/projects/boardgame/boardgame-06.jpg", alt: "Bản đồ trò chơi dạng đường đi uốn lượn qua phong cảnh xanh.", title: "Hành trình", subtitle: "Game concept" }
];

export const projectArtworkGroups: ProjectArtworkGroup[] = [
  {
    id: "studio",
    title: "Studio",
    description: "Hình ảnh, chân dung và những concept tạo nên sắc thái riêng.",
    cover: studio[2],
    items: studio
  },
  {
    id: "arts",
    title: "Arts",
    description: "Tranh minh họa, phong cảnh và những thế giới nhỏ đầy màu sắc.",
    cover: arts[2],
    items: arts
  },
  {
    id: "boardgame",
    title: "Boardgame",
    description: "Ý tưởng bàn chơi, bản đồ hành trình và trải nghiệm tương tác.",
    cover: boardgame[1],
    items: boardgame
  }
];
