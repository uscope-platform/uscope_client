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


import {useCallback, useEffect, useRef, useState} from "react";

import {up_rpu_program} from "#client_core/index.js";
import {error_text} from "#client_core/proxy/errors.js";
import {type core_status, RPU_CORES} from "./rpu_info.js";

/// how often the state of the cores is read while the page is shown
const POLL_PERIOD_MS = 2000;

const initial_status = (): Record<number, core_status> =>
    Object.fromEntries(RPU_CORES.map((core) => [core, {state: undefined, error: undefined, busy: null}]));

/// The state of the RPU cores, read when the page opens, every few seconds while it is shown and after each action on a core
export const useRpuStatus = () => {
    const [status, set_status] = useState<Record<number, core_status>>(initial_status);
    // the reads of a core that were started, so that an older one that answers late does not hide a newer one
    const read_counter = useRef<Record<number, number>>({});

    const update = (core: number, change: Partial<core_status>) =>
        set_status((current) => ({...current, [core]: {...current[core]!, ...change}}));

    const refresh_core = useCallback(async (core: number) => {
        const read = (read_counter.current[core] ?? 0) + 1;
        read_counter.current[core] = read;
        try{
            const state = await up_rpu_program.get_core_status(core);
            if(read_counter.current[core] === read) update(core, {state: String(state).trim(), error: undefined});
        } catch (err) {
            if(read_counter.current[core] === read) update(core, {error: error_text(err)});
        }
    }, []);

    const refresh = useCallback(() => Promise.all(RPU_CORES.map(refresh_core)), [refresh_core]);

    useEffect(() => {
        refresh();
        const timer = setInterval(() => {
            if(!document.hidden) refresh();
        }, POLL_PERIOD_MS);
        return () => clearInterval(timer);
    }, [refresh]);

    /// runs an action on a core, marking it busy meanwhile, then reads its state again
    const run_on_core = useCallback(async (core: number, busy: "loading" | "stopping", action: () => Promise<void>) => {
        update(core, {busy: busy});
        try{
            await action();
        } finally {
            update(core, {busy: null});
            await refresh_core(core);
        }
    }, [refresh_core]);

    return {status, refresh, run_on_core};
};
