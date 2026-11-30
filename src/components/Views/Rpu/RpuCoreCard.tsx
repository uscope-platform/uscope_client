// Copyright 2025 Filippo Savi
// Author: Filippo Savi <filssavi@gmail.com>
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.


import React, {useState} from "react";
import {styled} from "goober";
import {MdPlayArrow, MdStop} from "react-icons/md";

import {Button, ColorTheme, SelectField} from "#UI/index.js";
import type {rpu_program_model, SimpleNumberOption} from "#interfaces/index.js";
import {type core_status, state_color} from "./rpu_info.js";

const Card = styled('section')`
  display: flex;
  flex-direction: column;
  gap: 0.7em;
  flex: 1 1 16rem;
  max-width: 24rem;
  padding: 0.8em 1.1em 1em;
  border-radius: 8px;
  border: 1px solid ${ColorTheme.background.borders};
  background: ${ColorTheme.background.level_3};
`

const Header = styled('div')`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6em;
  & > h3 {
    margin: 0;
    font-size: 1.05rem;
  }
`

const State = styled('span')`
  display: inline-flex;
  align-items: center;
  gap: 0.45em;
  padding: 0.15em 0.75em;
  border-radius: 1em;
  font-size: 0.9rem;
  border: 1px solid ${ColorTheme.background.bordersLight};
  background: ${ColorTheme.background.level_2};
`

const Dot = styled('span')`
  width: 0.6em;
  height: 0.6em;
  border-radius: 50%;
  flex-shrink: 0;
`

const Actions = styled('div')`
  display: flex;
  gap: 0.5em;
  & > button {
    display: flex;
    align-items: center;
    gap: 0.3em;
    font-size: 0.9rem;
    padding: 0.35em 0.9em;
  }
  & > button:disabled {
    opacity: 0.45;
    cursor: default;
  }
`

const Hint = styled('span')`
  font-size: 0.85rem;
  opacity: 0.6;
  font-style: italic;
`

const STATE_COLORS = {
    running: ColorTheme.scope_status["run"],
    warning: ColorTheme.scope_status["wait"],
    failed: ColorTheme.scope_status["stop"],
    idle: ColorTheme.inactive_icons_color,
};

const state_text = (status: core_status): string => {
    if(status.busy === "loading") return "loading…";
    if(status.busy === "stopping") return "stopping…";
    if(status.error !== undefined) return "unreachable";
    return status.state ?? "…";
};

interface RpuCoreCardProps {
    core: number;
    status: core_status;
    /// the programs stored for this core
    programs: rpu_program_model[];
    /// the program the picker starts on, when it is one of this core
    preferred: number | undefined;
    on_load: (program: rpu_program_model) => void;
    on_stop: () => void;
}

export let RpuCoreCard = (props: RpuCoreCardProps) => {

    const [picked, set_picked] = useState<number | undefined>(undefined);

    // what the user picked, else the program selected in the list, else the first one of the core
    const choice = [picked, props.preferred, props.programs[0]?.id]
        .map((id) => props.programs.find((p) => p.id === id))
        .find((p) => p !== undefined);

    const options: SimpleNumberOption[] = props.programs.map((p) => ({value: p.id, label: p.name}));
    const busy = props.status.busy !== null;
    const can_stop = !busy && props.status.state !== undefined && props.status.state !== "offline";

    return (
        <Card aria-label={"RPU core " + props.core}>
            <Header>
                <h3>Core {props.core}</h3>
                <State title={props.status.error}>
                    <Dot style={{background: busy ? STATE_COLORS.warning : state_color(props.status, STATE_COLORS)}}/>
                    {state_text(props.status)}
                </State>
            </Header>
            {props.programs.length === 0
                ? <Hint>No program is stored for this core: add one, or move one to it</Hint>
                : <SelectField<SimpleNumberOption>
                    stacked
                    name={"rpu_core_" + props.core + "_program"}
                    label="Program"
                    value={options.find((o) => o.value === choice?.id) ?? null}
                    options={options}
                    onChange={(option) => set_picked(option?.value)}
                />
            }
            <Actions>
                <Button
                    disabled={busy || choice === undefined}
                    title={choice !== undefined ? "Load " + choice.name + " on core " + props.core + " and start it, stopping what runs there" : undefined}
                    onClick={() => choice !== undefined && props.on_load(choice)}
                >
                    <MdPlayArrow size="1.2em"/> Load
                </Button>
                <Button disabled={!can_stop} title="Stop the core" onClick={props.on_stop}>
                    <MdStop size="1.2em"/> Stop
                </Button>
            </Actions>
        </Card>
    );
};
