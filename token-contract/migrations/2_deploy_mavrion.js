const MavrionToken = artifacts.require("MavrionToken");

const INITIAL_RECIPIENT = "TAZarhoVvo42DhWQ2q69hP5k1Bw372XU2o";

module.exports = function (deployer) {
  deployer.deploy(MavrionToken, INITIAL_RECIPIENT);
};
