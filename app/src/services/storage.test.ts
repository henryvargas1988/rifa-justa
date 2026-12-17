import { beforeEach, describe, expect, it } from 'vitest';
import { loadPlayers, loadTeamCount, savePlayers, saveTeamCount } from './storage';

describe('storage service', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('guarda y recupera participantes válidos', () => {
    const players = [
      { id: '1', name: 'Adrian', level: 4 },
      { id: '2', name: 'Walter', level: 3 },
    ];
    savePlayers(players);
    expect(loadPlayers()).toEqual(players);
  });

  it('tolera JSON corrupto o datos inválidos en localStorage sin lanzar excepción', () => {
    window.localStorage.setItem('rifa_justa_players_v1', '{json_roto');
    expect(loadPlayers()).toEqual([]);

    window.localStorage.setItem(
      'rifa_justa_players_v1',
      JSON.stringify([
        { id: '1', name: 'Valid', level: 3 },
        { id: '', name: 'SinId', level: 3 },
        { id: '2', name: 'NivelMalo', level: 9 },
      ]),
    );
    expect(loadPlayers()).toEqual([{ id: '1', name: 'Valid', level: 3 }]);
  });

  it('guarda y recupera la cantidad de equipos válida', () => {
    expect(loadTeamCount()).toBe(2);
    saveTeamCount(3);
    expect(loadTeamCount()).toBe(3);

    window.localStorage.setItem('rifa_justa_team_count_v1', '1');
    expect(loadTeamCount()).toBe(2);
  });
});
