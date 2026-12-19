# NeuroZoo Chess

A client-side chess laboratory with nine experimental opponents. No accounts, no server database, no API keys.

## Run
Serve this folder with any static HTTP server. Example: `python3 -m http.server 8000`.
Open http://localhost:8000.

## Chess
Custom JS move generator handles castling, en passant, promotion, checkmate, stalemate, repetition, 50-move rule and insufficient material. Click two squares; on promotion, select a piece. Spectate can run any two opponents, including the same species. The round-robin league plays 36 actual matches, with an 80-ply draw cap. Results and personal match records are stored locally.

## Model transparency
The roundworm graph is a 64-node weighted induced subgraph of OpenWorm's legacy UpdSSData CSV, derived from published C. elegans connectomics. The 64 nodes were selected by weighted degree among uppercase-labelled neural nodes and the 1,019 induced edge rows retain the weights and chemical/electrical type flags. The chess feature encoder, positive magnitudes, four recurrent activation passes and readout are synthetic; this is not a physiological simulation. Other animals are synthetic rule/search/ensemble models, not connectome simulations. Lab ratings are internal round-robin updates, not human Elo.

Data: https://github.com/openworm/ConnectomeToolbox/blob/main/cect/data/herm_full_edgelist.csv
Research: https://www.nature.com/articles/s41586-019-1352-7
Fruit fly background research: https://www.nature.com/articles/s41586-024-07558-y
