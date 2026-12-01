from ultralytics import YOLO

PERSON_CLASS_ID = 0


class PersonCounter:
    """Counts people crossing a horizontal line using YOLO detection + tracking.

    A track moving from above the line to below it counts as "in"; the
    reverse direction counts as "out". The line position is a ratio of the
    frame height (0.5 = middle of the frame).
    """

    def __init__(self, line_y_ratio: float = 0.5):
        self.model = YOLO("yolov8n.pt")
        self.line_y_ratio = line_y_ratio
        self.track_sides: dict[int, str] = {}
        self.in_count = 0
        self.out_count = 0

    def process_frame(self, frame) -> dict:
        height = frame.shape[0]
        line_y = int(height * self.line_y_ratio)

        results = self.model.track(
            frame, persist=True, classes=[PERSON_CLASS_ID], verbose=False
        )[0]

        events = []
        detections = 0
        if results.boxes.id is not None:
            boxes = results.boxes.xywh.cpu().numpy()
            track_ids = results.boxes.id.cpu().numpy().astype(int)
            detections = len(track_ids)

            for (_, cy, _, _), track_id in zip(boxes, track_ids):
                side = "above" if cy < line_y else "below"
                prev_side = self.track_sides.get(track_id)

                if prev_side and prev_side != side:
                    if prev_side == "above" and side == "below":
                        self.in_count += 1
                        events.append("in")
                    elif prev_side == "below" and side == "above":
                        self.out_count += 1
                        events.append("out")

                self.track_sides[track_id] = side

        return {
            "line_y": line_y,
            "frame_height": height,
            "detections": detections,
            "events": events,
            "in_count": self.in_count,
            "out_count": self.out_count,
        }
