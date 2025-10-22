from __future__ import annotations

from typing import Dict, Iterable, Optional

from .models import Mission


class MissionRepository:
    """Simple in-memory storage for missions.

    The repository isolates persistence concerns from the API layer which makes
    it easier to swap to a database later on.
    """

    def __init__(self) -> None:
        self._missions: Dict[str, Mission] = {}

    def add(self, mission: Mission) -> None:
        self._missions[mission.id] = mission

    def get(self, mission_id: str) -> Mission:
        mission = self._missions.get(mission_id)
        if not mission:
            raise KeyError(mission_id)
        return mission

    def list(self) -> Iterable[Mission]:
        return self._missions.values()

    def remove(self, mission_id: str) -> None:
        self._missions.pop(mission_id, None)

    def clear(self) -> None:
        self._missions.clear()


repository = MissionRepository()
