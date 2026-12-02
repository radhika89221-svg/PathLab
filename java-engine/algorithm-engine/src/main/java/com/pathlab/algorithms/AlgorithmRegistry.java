
package com.pathlab.algorithms;

import java.util.HashMap;
import java.util.Map;

public class AlgorithmRegistry {

    private final Map<String, PathfindingAlgorithm> algorithms =
            new HashMap<>();

    public AlgorithmRegistry() {
        register("bfs", new BFSAlgorithm());
        register("dfs", new DFSAlgorithm());
        register("dijkstra", new DijkstraAlgorithm());
        register("astar", new AStarAlgorithm());
        register("greedy", new GreedyAlgorithm());
        register("bidirectional-bfs", new BidirectionalBFSAlgorithm());
        register("iddfs", new IDDFSAlgorithm());
        register("bellman-ford", new BellmanFordAlgorithm());
    }

    public void register(String id, PathfindingAlgorithm algorithm) {
        algorithms.put(id.toLowerCase(), algorithm);
    }

    public PathfindingAlgorithm getAlgorithm(String id) {

        if (id == null) {
            throw new IllegalArgumentException(
                    "Algorithm ID cannot be null"
            );
        }

        PathfindingAlgorithm algorithm =
                algorithms.get(id.toLowerCase());

        if (algorithm == null) {
            throw new IllegalArgumentException(
                    "Unsupported algorithm: " + id
            );
        }

        return algorithm;
    }

    public boolean isSupported(String id) {
        return id != null && algorithms.containsKey(id.toLowerCase());
    }
}
